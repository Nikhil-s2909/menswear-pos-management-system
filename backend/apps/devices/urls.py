from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DeviceViewSet, register_or_ping_device

router = DefaultRouter()
router.register(r'devices', DeviceViewSet, basename='devices')

urlpatterns = [
    path('devices/ping/', register_or_ping_device, name='device_ping'),
    path('', include(router.urls)),
]
