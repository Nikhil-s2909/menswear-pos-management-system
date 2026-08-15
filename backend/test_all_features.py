import os
import django
import sys

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from products.models import Product, Category, Brand, Size, Color, ProductVariant
from customers.models import Customer
from sales.models import Sale
from sales.services import CheckoutService
from products.serializers import ProductSerializer
from customers.serializers import CustomerSerializer

User = get_user_model()

def run_tests():
    print("=== STARTING POS SYSTEM ENHANCEMENT VERIFICATION TESTS ===")
    
    # 1. Fetch or create test user
    admin_user = User.objects.filter(username='admin').first()
    assert admin_user is not None, "Admin user should exist"
    print("[OK] User verification: Admin user loaded.")

    # 2. Test Product Creation with Image Validation & Serialization
    cat, _ = Category.objects.get_or_create(name="Test Apparel Category")
    brand, _ = Brand.objects.get_or_create(name="Test Brand")
    size, _ = Size.objects.get_or_create(name="XL", defaults={'sort_order': 1})
    color, _ = Color.objects.get_or_create(name="Navy Blue", defaults={'hex_code': '#000080'})

    # Create dummy 1x1 GIF image file
    small_gif = (
        b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff'
        b'\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00'
        b'\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'
    )
    image_file = SimpleUploadedFile("test_shirt.gif", small_gif, content_type="image/gif")

    prod = Product.objects.create(
        name="Premium Denim Jacket",
        sku="JKT-DEN-999",
        category=cat,
        brand=brand,
        selling_price=2499.00,
        purchase_price=1200.00,
        image=image_file
    )
    
    variant = ProductVariant.objects.create(
        product=prod,
        size=size,
        color=color,
        sku="JKT-DEN-999-XL-BLU",
        barcode="8909998887771",
        stock_quantity=20,
        selling_price=2499.00
    )

    ser = ProductSerializer(prod)
    assert ser.data['image_url'] is not None, "ProductSerializer image_url should be populated"
    print(f"[OK] Product Image Test: Product ID #{prod.id} created with image '{prod.image.name}' and image_url '{ser.data['image_url']}'.")

    # 3. Test Customer Auto-detection & Duplicate Phone Prevention
    test_phone = "9876500000"
    Customer.objects.filter(phone=test_phone).delete()
    
    cust = Customer.objects.create(
        name="Alex Mercer",
        phone=test_phone,
        email="alex@example.com",
        address="42 Tech Park, Suite 5"
    )
    print(f"[OK] Customer Test: Customer ID #{cust.id} '{cust.name}' ({cust.phone}) created.")

    # Duplicate phone assertion
    duplicate_failed = False
    try:
        Customer.objects.create(name="Duplicate User", phone=test_phone)
    except Exception:
        duplicate_failed = True
    assert duplicate_failed, "Creating customer with duplicate phone number must fail"
    print("[OK] Duplicate Phone Safety Test: Prevented duplicate phone registration successfully.")

    # 4. Test POS Checkout linked with Customer
    cart_items = [
        {
            'variant_id': variant.id,
            'quantity': 2,
            'selling_price': 2499.00,
            'discount_amount': 0
        }
    ]
    payment_methods = [{'method': 'CASH', 'amount': 5247.90}]
    
    sale = CheckoutService.process_checkout(
        user=admin_user,
        cart_items=cart_items,
        payment_methods=payment_methods,
        customer_id=cust.id,
        discount_amount=0
    )
    
    cust.refresh_from_db()
    assert sale.customer_id == cust.id, "Sale should be linked to customer ID"
    assert cust.total_purchases_count >= 1, "Customer total_purchases_count should be updated"
    assert cust.total_spent > 0, "Customer total_spent should be updated"
    print(f"[OK] Customer-linked Checkout Test: Invoice #{sale.invoice_number} created for {cust.name}. Total: Rs. {sale.grand_total}. Customer total spent now: Rs. {cust.total_spent}.")

    # 5. Test Walk-in Sale (Without Customer)
    walkin_sale = CheckoutService.process_checkout(
        user=admin_user,
        cart_items=cart_items,
        payment_methods=payment_methods,
        customer_id=None,
        discount_amount=0
    )
    assert walkin_sale.customer is None, "Walk-in sale customer should be None"
    print(f"[OK] Walk-in Checkout Test: Invoice #{walkin_sale.invoice_number} created without customer successfully.")

    print("\nALL 5 SYSTEM BACKEND VERIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == '__main__':
    run_tests()
