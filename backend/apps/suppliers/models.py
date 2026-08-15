from django.db import models

class Supplier(models.Model):
    name = models.CharField(max_length=150)
    company_name = models.CharField(max_length=150, blank=True, default='')
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default='')
    address = models.TextField(blank=True, default='')
    gst_number = models.CharField(max_length=30, blank=True, default='')
    outstanding_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.company_name or 'Individual'})"
