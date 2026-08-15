from rest_framework import viewsets, permissions, filters, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.db.models import Q
from .models import Category, Brand, Size, Color, Product, ProductVariant
from .serializers import (
    CategorySerializer, BrandSerializer, SizeSerializer,
    ColorSerializer, ProductSerializer, ProductVariantSerializer
)

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by('name')
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]

class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all().order_by('name')
    serializer_class = BrandSerializer
    permission_classes = [permissions.IsAuthenticated]

class SizeViewSet(viewsets.ModelViewSet):
    queryset = Size.objects.all().order_by('sort_order', 'name')
    serializer_class = SizeSerializer
    permission_classes = [permissions.IsAuthenticated]

class ColorViewSet(viewsets.ModelViewSet):
    queryset = Color.objects.all().order_by('name')
    serializer_class = ColorSerializer
    permission_classes = [permissions.IsAuthenticated]

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().order_by('-created_at')
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'sku', 'barcode', 'category__name', 'brand__name']

    @action(detail=False, methods=['get'])
    def pos_search(self, request):
        query = request.query_params.get('q', '').strip()
        if not query:
            products = Product.objects.filter(is_active=True)[:30]
            return Response(ProductSerializer(products, many=True).data)

        products = Product.objects.filter(
            Q(name__icontains=query) |
            Q(sku__icontains=query) |
            Q(barcode__iexact=query) |
            Q(variants__sku__icontains=query) |
            Q(variants__barcode__iexact=query),
            is_active=True
        ).distinct()[:30]

        return Response(ProductSerializer(products, many=True).data)

    @action(detail=False, methods=['get'])
    def scan_barcode(self, request):
        code = request.query_params.get('code', '').strip()
        if not code:
            return Response({'error': 'Barcode parameter required'}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Search Variant Barcode
        variant = ProductVariant.objects.filter(Q(barcode__iexact=code) | Q(sku__iexact=code), is_active=True).first()
        if variant:
            return Response({
                'type': 'variant',
                'variant': ProductVariantSerializer(variant).data,
                'product': ProductSerializer(variant.product).data
            })

        # 2. Search Main Product Barcode
        product = Product.objects.filter(Q(barcode__iexact=code) | Q(sku__iexact=code), is_active=True).first()
        if product:
            return Response({
                'type': 'product',
                'product': ProductSerializer(product).data
            })

        return Response({'error': 'No matching product or variant found for barcode'}, status=status.HTTP_404_NOT_FOUND)

class ProductVariantViewSet(viewsets.ModelViewSet):
    queryset = ProductVariant.objects.all()
    serializer_class = ProductVariantSerializer
    permission_classes = [permissions.IsAuthenticated]
