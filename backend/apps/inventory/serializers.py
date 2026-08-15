from rest_framework import serializers
from .models import InventoryTransaction

class InventoryTransactionSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.username')
    product_name = serializers.ReadOnlyField(source='product_variant.product.name')
    size_name = serializers.ReadOnlyField(source='product_variant.size.name')
    color_name = serializers.ReadOnlyField(source='product_variant.color.name')
    sku = serializers.ReadOnlyField(source='product_variant.sku')

    class Meta:
        model = InventoryTransaction
        fields = '__all__'
