from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from decimal import Decimal
from .models import Purchase, PurchaseItem
from .serializers import PurchaseSerializer
from products.models import ProductVariant
from inventory.models import InventoryTransaction
from suppliers.models import Supplier

class PurchaseViewSet(viewsets.ModelViewSet):
    queryset = Purchase.objects.all().order_by('-created_at')
    serializer_class = PurchaseSerializer
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        supplier_id = request.data.get('supplier')
        invoice_number = request.data.get('invoice_number')
        purchase_date = request.data.get('purchase_date')
        items = request.data.get('items', [])
        payment_status = request.data.get('payment_status', Purchase.PaymentStatus.PAID)
        notes = request.data.get('notes', '')

        if not supplier_id or not invoice_number or not items:
            return Response({'error': 'Supplier, Invoice # and items are required'}, status=status.HTTP_400_BAD_REQUEST)

        supplier = Supplier.objects.get(id=supplier_id)
        subtotal = Decimal('0.00')
        tax_amount = Decimal('0.00')
        items_to_create = []

        for item in items:
            variant_id = item['variant_id']
            qty = int(item['quantity'])
            cost_price = Decimal(str(item['purchase_price']))
            gst_pct = Decimal(str(item.get('gst_percent', 0)))

            variant = ProductVariant.objects.select_for_update().get(id=variant_id)
            item_subtotal = cost_price * qty
            item_tax = (item_subtotal * gst_pct) / Decimal('100.00')
            item_total = item_subtotal + item_tax

            subtotal += item_subtotal
            tax_amount += item_tax

            items_to_create.append({
                'variant': variant,
                'quantity': qty,
                'purchase_price': cost_price,
                'gst_percent': gst_pct,
                'total_price': item_total
            })

        grand_total = subtotal + tax_amount

        purchase = Purchase.objects.create(
            supplier=supplier,
            invoice_number=invoice_number,
            purchase_date=purchase_date,
            subtotal=subtotal,
            tax_amount=tax_amount,
            grand_total=grand_total,
            payment_status=payment_status,
            created_by=request.user,
            notes=notes
        )

        for idata in items_to_create:
            variant = idata['variant']
            qty = idata['quantity']

            PurchaseItem.objects.create(
                purchase=purchase,
                product_variant=variant,
                quantity=qty,
                purchase_price=idata['purchase_price'],
                gst_percent=idata['gst_percent'],
                total_price=idata['total_price']
            )

            # Auto-increase stock
            variant.stock_quantity += qty
            variant.purchase_price = idata['purchase_price'] # Update latest purchase cost price
            variant.save()

            # Record Inventory Transaction Log
            InventoryTransaction.objects.create(
                product_variant=variant,
                quantity_change=qty,
                movement_type=InventoryTransaction.MovementType.PURCHASE,
                reference_id=invoice_number,
                user=request.user,
                notes=f"Purchase Order #{invoice_number} from {supplier.name}"
            )

        return Response(PurchaseSerializer(purchase).data, status=status.HTTP_201_CREATED)
