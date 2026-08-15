from django.db import transaction
from django.utils import timezone
from decimal import Decimal
from .models import Sale, SaleItem, Payment, SalesReturn, SalesReturnItem
from products.models import ProductVariant
from inventory.models import InventoryTransaction
from customers.models import Customer
from store_settings.models import ShopSettings

class CheckoutService:
    @staticmethod
    @transaction.atomic
    def process_checkout(user, cart_items, payment_methods, customer_id=None, discount_amount=0, notes='', device=None):
        settings_obj = ShopSettings.get_settings()
        prefix = settings_obj.invoice_prefix or 'MW-2026-'
        
        # Generate Unique Sequential Invoice Number
        last_sale = Sale.objects.select_for_update().order_by('-id').first()
        next_id = (last_sale.id + 1) if last_sale else 1
        invoice_number = f"{prefix}{next_id:06d}"

        # 1. Fetch Customer if provided
        customer = None
        if customer_id:
            customer = Customer.objects.select_for_update().filter(id=customer_id).first()

        # 2. Compute Cart Totals & Validate Variant Stock
        subtotal = Decimal('0.00')
        tax_amount = Decimal('0.00')
        sale_items_data = []

        for item in cart_items:
            variant_id = item['variant_id']
            qty = int(item['quantity'])
            item_discount = Decimal(str(item.get('discount_amount', 0)))

            variant = ProductVariant.objects.select_for_update().get(id=variant_id)
            if variant.stock_quantity < qty:
                raise ValueError(f"Insufficient stock for {variant.product.name} ({variant.size.name}/{variant.color.name}). Available: {variant.stock_quantity}, Requested: {qty}")

            unit_price = Decimal(str(item.get('selling_price', variant.selling_price)))
            item_subtotal = (unit_price * qty) - item_discount
            item_tax = (item_subtotal * variant.product.gst_percent) / Decimal('100.00')
            item_total = item_subtotal + item_tax

            subtotal += item_subtotal
            tax_amount += item_tax

            sale_items_data.append({
                'variant': variant,
                'quantity': qty,
                'unit_price': unit_price,
                'discount_amount': item_discount,
                'tax_percent': variant.product.gst_percent,
                'total_price': item_total
            })

        bill_discount = Decimal(str(discount_amount))
        grand_total = subtotal + tax_amount - bill_discount

        # 3. Create Sale Record
        sale = Sale.objects.create(
            invoice_number=invoice_number,
            cashier=user,
            customer=customer,
            device=device,
            subtotal=subtotal,
            discount_amount=bill_discount,
            tax_amount=tax_amount,
            grand_total=grand_total,
            payment_status=Sale.PaymentStatus.PAID,
            notes=notes
        )

        # 4. Create Sale Items & Update Stock Ledger
        for sdata in sale_items_data:
            variant = sdata['variant']
            qty = sdata['quantity']

            SaleItem.objects.create(
                sale=sale,
                product_variant=variant,
                unit_price=sdata['unit_price'],
                quantity=qty,
                discount_amount=sdata['discount_amount'],
                tax_percent=sdata['tax_percent'],
                total_price=sdata['total_price']
            )

            # Deduct stock
            variant.stock_quantity -= qty
            variant.save()

            # Record Inventory Transaction Log
            InventoryTransaction.objects.create(
                product_variant=variant,
                quantity_change=-qty,
                movement_type=InventoryTransaction.MovementType.SALE,
                reference_id=invoice_number,
                user=user,
                notes=f"POS Sale Invoice #{invoice_number}"
            )

        # 5. Record Payment Entries
        for pmethod in payment_methods:
            Payment.objects.create(
                sale=sale,
                payment_method=pmethod.get('method', Payment.PaymentMethod.CASH),
                amount=Decimal(str(pmethod.get('amount', grand_total))),
                transaction_ref=pmethod.get('transaction_ref', '')
            )

        # 6. Update Customer metrics
        if customer:
            customer.total_spent += grand_total
            customer.total_purchases_count += 1
            customer.save()

        return sale

    @staticmethod
    @transaction.atomic
    def process_return(user, sale_id, items_to_return, refund_method='CASH', reason=''):
        sale = Sale.objects.select_for_update().get(id=sale_id)
        
        prefix = "RET-"
        last_return = SalesReturn.objects.select_for_update().order_by('-id').first()
        next_id = (last_return.id + 1) if last_return else 1
        return_number = f"{prefix}{next_id:06d}"

        total_refund = Decimal('0.00')

        sales_return = SalesReturn.objects.create(
            sale=sale,
            return_number=return_number,
            processed_by=user,
            total_refund_amount=Decimal('0.00'),
            refund_method=refund_method,
            reason=reason
        )

        for ritem in items_to_return:
            sale_item_id = ritem['sale_item_id']
            qty_return = int(ritem['quantity'])

            sale_item = SaleItem.objects.select_for_update().get(id=sale_item_id, sale=sale)
            unit_price = sale_item.total_price / Decimal(str(sale_item.quantity))
            item_refund = unit_price * Decimal(str(qty_return))
            total_refund += item_refund

            SalesReturnItem.objects.create(
                sales_return=sales_return,
                sale_item=sale_item,
                quantity_returned=qty_return,
                refund_amount=item_refund
            )

            # Restock inventory
            variant = sale_item.product_variant
            variant.stock_quantity += qty_return
            variant.save()

            # Record Inventory Restock Log
            InventoryTransaction.objects.create(
                product_variant=variant,
                quantity_change=qty_return,
                movement_type=InventoryTransaction.MovementType.SALE_RETURN,
                reference_id=return_number,
                user=user,
                notes=f"Sales Return #{return_number} for Invoice #{sale.invoice_number}"
            )

        sales_return.total_refund_amount = total_refund
        sales_return.save()

        return sales_return
