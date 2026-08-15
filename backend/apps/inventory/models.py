from django.db import models
from django.conf import settings
from products.models import ProductVariant

class InventoryTransaction(models.Model):
    class MovementType(models.TextChoices):
        STOCK_IN = 'STOCK_IN', 'Stock In'
        STOCK_OUT = 'STOCK_OUT', 'Stock Out'
        ADJUSTMENT = 'ADJUSTMENT', 'Stock Adjustment'
        PURCHASE = 'PURCHASE', 'Purchase Receive'
        SALE = 'SALE', 'POS Sale'
        SALE_RETURN = 'SALE_RETURN', 'Sales Return'

    product_variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, related_name='inventory_logs')
    quantity_change = models.IntegerField(help_text="Positive for addition, negative for deduction")
    movement_type = models.CharField(max_length=20, choices=MovementType.choices)
    reference_id = models.CharField(max_length=100, blank=True, default='')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.product_variant} | {self.movement_type} | Qty: {self.quantity_change}"
