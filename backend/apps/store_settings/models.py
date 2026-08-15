from django.db import models

class ShopSettings(models.Model):
    shop_name = models.CharField(max_length=150, default="Men's Wear Retail POS")
    logo = models.ImageField(upload_to='shop/', blank=True, null=True)
    address = models.TextField(default="123 Fashion Street, City")
    phone = models.CharField(max_length=30, default="+91 98765 43210")
    email = models.EmailField(default="contact@menswearpos.local")
    gst_number = models.CharField(max_length=30, default="22AAAAA0000A1Z5")
    invoice_prefix = models.CharField(max_length=20, default="MW-2026-")
    default_tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=5.00)
    currency_symbol = models.CharField(max_length=10, default="₹")
    receipt_footer = models.TextField(default="Thank you for shopping with us! Visit again.")
    low_stock_threshold = models.IntegerField(default=5)
    thermal_paper_width = models.CharField(max_length=10, choices=[('58mm', '58mm Roll'), ('80mm', '80mm Roll')], default='80mm')

    def save(self, *args, **kwargs):
        # Enforce singleton setting instance
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get_settings(cls):
        settings_obj, _ = cls.objects.get_or_create(pk=1)
        return settings_obj

    def __str__(self):
        return self.shop_name
