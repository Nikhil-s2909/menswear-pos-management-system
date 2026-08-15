from django.db import models
from django.conf import settings
from customers.models import Customer
from devices.models import Device
from products.models import ProductVariant

class Sale(models.Model):
    class PaymentStatus(models.TextChoices):
        PAID = 'PAID', 'Paid'
        PARTIAL = 'PARTIAL', 'Partially Paid'
        REFUNDED = 'REFUNDED', 'Refunded'

    invoice_number = models.CharField(max_length=60, unique=True)
    date_time = models.DateTimeField(auto_now_add=True)
    cashier = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='sales')
    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True, related_name='sales')
    device = models.ForeignKey(Device, on_delete=models.SET_NULL, null=True, blank=True)

    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    grand_total = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PAID)
    notes = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-date_time']

    def __str__(self):
        return f"Invoice #{self.invoice_number} - Total: {self.grand_total}"

class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items')
    product_variant = models.ForeignKey(ProductVariant, on_delete=models.PROTECT)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    quantity = models.IntegerField(default=1)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    tax_percent = models.DecimalField(max_digits=5, decimal_places=2, default=5.00)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product_variant.product.name} ({self.product_variant.size.name}/{self.product_variant.color.name}) x {self.quantity}"

class Payment(models.Model):
    class PaymentMethod(models.TextChoices):
        CASH = 'CASH', 'Cash'
        UPI = 'UPI', 'UPI / QR Code'
        CARD = 'CARD', 'Credit / Debit Card'
        BANK_TRANSFER = 'BANK_TRANSFER', 'Bank Transfer'

    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='payments')
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.CASH)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    transaction_ref = models.CharField(max_length=100, blank=True, default='')

    def __str__(self):
        return f"{self.payment_method}: {self.amount}"

class SalesReturn(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.PROTECT, related_name='returns')
    return_number = models.CharField(max_length=60, unique=True)
    date_time = models.DateTimeField(auto_now_add=True)
    processed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    total_refund_amount = models.DecimalField(max_digits=12, decimal_places=2)
    refund_method = models.CharField(max_length=20, choices=Payment.PaymentMethod.choices, default=Payment.PaymentMethod.CASH)
    reason = models.TextField(blank=True, default='')

    def __str__(self):
        return f"Return #{self.return_number} for Invoice #{self.sale.invoice_number}"

class SalesReturnItem(models.Model):
    sales_return = models.ForeignKey(SalesReturn, on_delete=models.CASCADE, related_name='items')
    sale_item = models.ForeignKey(SaleItem, on_delete=models.PROTECT)
    quantity_returned = models.IntegerField()
    refund_amount = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"Returned {self.quantity_returned} of {self.sale_item.product_variant}"
