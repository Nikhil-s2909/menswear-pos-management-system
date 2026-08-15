from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ShopSettingsViewSet, backup_database, restore_database

router = DefaultRouter()
router.register(r'config', ShopSettingsViewSet, basename='store_config')

urlpatterns = [
    path('backup/', backup_database, name='backup_database'),
    path('restore/', restore_database, name='restore_database'),
    path('', include(router.urls)),
]
