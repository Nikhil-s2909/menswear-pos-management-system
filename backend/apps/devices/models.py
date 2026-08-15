from django.db import models
from django.conf import settings

class Device(models.Model):
    class DeviceType(models.TextChoices):
        BILLING_PC = 'BILLING_PC', 'Billing PC'
        ADMIN_PC = 'ADMIN_PC', 'Admin PC'
        MANAGER_MOBILE = 'MANAGER_MOBILE', 'Manager Mobile'
        STAFF_MOBILE = 'STAFF_MOBILE', 'Staff Mobile'
        TABLET = 'TABLET', 'Tablet'

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending Approval'
        APPROVED = 'APPROVED', 'Approved'
        DISABLED = 'DISABLED', 'Disabled'

    device_id = models.CharField(max_length=64, unique=True)
    name = models.CharField(max_length=100, default='Unnamed Terminal')
    device_type = models.CharField(max_length=20, choices=DeviceType.choices, default=DeviceType.BILLING_PC)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='devices')
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default='')
    last_active = models.DateTimeField(auto_now=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.APPROVED)
    registered_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.device_id}) - {self.get_status_display()}"
