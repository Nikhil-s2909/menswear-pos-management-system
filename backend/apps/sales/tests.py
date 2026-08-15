from django.test import TestCase
from django.contrib.auth import get_user_model
from products.models import Category, Brand, Size, Color, Product, ProductVariant
from sales.models import Sale, SaleItem
from inventory.models import InventoryTransaction
from sales.services import CheckoutService

User = get_user_model()

class POSCheckoutTestCase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='cashier_test', password='password123', role=User.Role.CASHIER)
        self.category = Category.objects.create(name='Shirts')
        self.size = Size.objects.create(name='M', sort_order=1)
        self.color = Color.objects.create(name='Blue', hex_code='#0000FF')
        self.product = Product.objects.create(
            name='Slim Cotton Shirt',
            sku='SHIRT-001',
            category=self.category,
            mrp=1999.00,
            purchase_price=800.00,
            selling_price=1500.00,
            gst_percent=5.00
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            size=self.size,
            color=self.color,
            sku='SHIRT-001-M-BLU',
            barcode='890000000001',
            stock_quantity=10,
            purchase_price=800.00,
            selling_price=1500.00
        )

    def test_checkout_deducts_stock_and_logs_inventory(self):
        cart_items = [
            {
                'variant_id': self.variant.id,
                'quantity': 2,
                'selling_price': 1500.00,
                'discount_amount': 0
            }
        ]
        payment_methods = [{'method': 'CASH', 'amount': 3150.00}]

        sale = CheckoutService.process_checkout(
            user=self.user,
            cart_items=cart_items,
            payment_methods=payment_methods,
            discount_amount=0
        )

        # Refresh variant from DB
        self.variant.refresh_from_db()

        self.assertEqual(sale.invoice_number, 'MW-2026-000001')
        self.assertEqual(self.variant.stock_quantity, 8) # 10 - 2 = 8
        self.assertEqual(SaleItem.objects.count(), 1)
        
        # Verify Inventory Transaction Log
        inv_log = InventoryTransaction.objects.filter(reference_id=sale.invoice_number).first()
        self.assertIsNotNone(inv_log)
        self.assertEqual(inv_log.quantity_change, -2)
        self.assertEqual(inv_log.movement_type, InventoryTransaction.MovementType.SALE)
