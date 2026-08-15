from rest_framework import serializers
from .models import Sale, SaleItem, Payment, SalesReturn, SalesReturnItem
from products.serializers import ProductVariantSerializer
from customers.serializers import CustomerSerializer

class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = ('sale',)

class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product_variant.product.name')
    size_name = serializers.ReadOnlyField(source='product_variant.size.name')
    color_name = serializers.ReadOnlyField(source='product_variant.color.name')
    sku = serializers.ReadOnlyField(source='product_variant.sku')

    class Meta:
        model = SaleItem
        fields = '__all__'
        read_only_fields = ('sale',)

class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)
    cashier_name = serializers.ReadOnlyField(source='cashier.get_full_name')
    customer_name = serializers.ReadOnlyField(source='customer.name')
    customer_phone = serializers.ReadOnlyField(source='customer.phone')

    class Meta:
        model = Sale
        fields = '__all__'

class SalesReturnItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='sale_item.product_variant.product.name')
    size_name = serializers.ReadOnlyField(source='sale_item.product_variant.size.name')
    color_name = serializers.ReadOnlyField(source='sale_item.product_variant.color.name')

    class Meta:
        model = SalesReturnItem
        fields = '__all__'
        read_only_fields = ('sales_return',)

class SalesReturnSerializer(serializers.ModelSerializer):
    items = SalesReturnItemSerializer(many=True, read_only=True)
    processed_by_name = serializers.ReadOnlyField(source='processed_by.username')
    invoice_number = serializers.ReadOnlyField(source='sale.invoice_number')

    class Meta:
        model = SalesReturn
        fields = '__all__'
