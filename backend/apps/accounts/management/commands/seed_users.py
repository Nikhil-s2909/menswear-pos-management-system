from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds initial default system users with role-based access'

    def handle(self, *args, **options):
        users_data = [
            {'username': 'admin', 'password': 'admin123', 'role': User.Role.ADMIN, 'email': 'admin@menswear.local', 'first_name': 'Shop', 'last_name': 'Admin', 'is_superuser': True, 'is_staff': True},
            {'username': 'manager', 'password': 'manager123', 'role': User.Role.MANAGER, 'email': 'manager@menswear.local', 'first_name': 'Store', 'last_name': 'Manager', 'is_superuser': False, 'is_staff': True},
            {'username': 'cashier', 'password': 'cashier123', 'role': User.Role.CASHIER, 'email': 'cashier@menswear.local', 'first_name': 'Billing', 'last_name': 'Cashier', 'is_superuser': False, 'is_staff': True},
            {'username': 'staff', 'password': 'staff123', 'role': User.Role.SALES_STAFF, 'email': 'staff@menswear.local', 'first_name': 'Sales', 'last_name': 'Assistant', 'is_superuser': False, 'is_staff': False},
        ]

        for udata in users_data:
            username = udata['username']
            password = udata.pop('password')
            user, created = User.objects.get_or_create(username=username, defaults=udata)
            if created:
                user.set_password(password)
                user.save()
                self.stdout.write(self.style.SUCCESS(f"User '{username}' created successfully with role {user.role}"))
            else:
                self.stdout.write(self.style.WARNING(f"User '{username}' already exists"))
