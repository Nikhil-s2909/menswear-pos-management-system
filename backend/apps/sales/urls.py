from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SaleViewSet, SalesReturnViewSet

router = DefaultRouter()
router.register(r'sales', SaleViewSet)
router.register(r'returns', SalesReturnViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
