from django.db import models

class Customer(models.Model):
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, unique=True)
    email = models.EmailField(blank=True, default='')
    address = models.TextField(blank=True, default='')
    total_spent = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_purchases_count = models.IntegerField(default=0)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.phone})"
