from rest_framework import serializers
from .models import Purchase, PurchaseItem
from suppliers.serializers import SupplierSerializer

class PurchaseItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product_variant.product.name')
    size_name = serializers.ReadOnlyField(source='product_variant.size.name')
    color_name = serializers.ReadOnlyField(source='product_variant.color.name')
    sku = serializers.ReadOnlyField(source='product_variant.sku')

    class Meta:
        model = PurchaseItem
        fields = '__all__'
        read_only_fields = ('purchase',)

class PurchaseSerializer(serializers.ModelSerializer):
    items = PurchaseItemSerializer(many=True, read_only=True)
    supplier_name = serializers.ReadOnlyField(source='supplier.name')

    class Meta:
        model = Purchase
        fields = '__all__'
