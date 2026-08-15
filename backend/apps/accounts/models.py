from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'Admin'
        MANAGER = 'MANAGER', 'Manager'
        CASHIER = 'CASHIER', 'Cashier'
        SALES_STAFF = 'SALES_STAFF', 'Sales Staff'

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.CASHIER
    )
    phone = models.CharField(max_length=15, blank=True, null=True)
    is_active_staff = models.BooleanField(default=True)

    def is_admin(self):
        return self.role == self.Role.ADMIN or self.is_superuser

    def is_manager(self):
        return self.role in [self.Role.ADMIN, self.Role.MANAGER] or self.is_superuser

    def is_cashier(self):
        return self.role in [self.Role.ADMIN, self.Role.MANAGER, self.Role.CASHIER] or self.is_superuser

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"
