from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.db import transaction
from .models import InventoryTransaction
from .serializers import InventoryTransactionSerializer
from products.models import ProductVariant

class InventoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = InventoryTransaction.objects.all().order_by('-timestamp')
    serializer_class = InventoryTransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['post'])
    @transaction.atomic
    def adjust_stock(self, request):
        variant_id = request.data.get('variant_id')
        new_quantity = request.data.get('new_quantity')
        reason = request.data.get('notes', 'Manual Stock Adjustment')

        if variant_id is None or new_quantity is None:
            return Response({'error': 'variant_id and new_quantity are required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            variant = ProductVariant.objects.select_for_update().get(id=variant_id)
            diff = int(new_quantity) - variant.stock_quantity
            variant.stock_quantity = int(new_quantity)
            variant.save()

            log = InventoryTransaction.objects.create(
                product_variant=variant,
                quantity_change=diff,
                movement_type=InventoryTransaction.MovementType.ADJUSTMENT,
                user=request.user,
                notes=reason
            )

            return Response(InventoryTransactionSerializer(log).data, status=status.HTTP_201_CREATED)
        except ProductVariant.DoesNotExist:
            return Response({'error': 'Product Variant not found'}, status=status.HTTP_404_NOT_FOUND)
