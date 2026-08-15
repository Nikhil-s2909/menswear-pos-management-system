from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from .models import Sale, SalesReturn
from .serializers import SaleSerializer, SalesReturnSerializer
from .services import CheckoutService

class SaleViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Sale.objects.all().order_by('-date_time')
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['post'])
    def checkout(self, request):
        try:
            cart_items = request.data.get('cart_items', [])
            payment_methods = request.data.get('payment_methods', [{'method': 'CASH', 'amount': 0}])
            customer_id = request.data.get('customer_id')
            discount_amount = request.data.get('discount_amount', 0)
            notes = request.data.get('notes', '')

            if not cart_items:
                return Response({'error': 'Cart cannot be empty'}, status=status.HTTP_400_BAD_REQUEST)

            sale = CheckoutService.process_checkout(
                user=request.user,
                cart_items=cart_items,
                payment_methods=payment_methods,
                customer_id=customer_id,
                discount_amount=discount_amount,
                notes=notes
            )

            return Response(SaleSerializer(sale).data, status=status.HTTP_201_CREATED)
        except ValueError as ve:
            return Response({'error': str(ve)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': f'Checkout failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def process_return(self, request, pk=None):
        try:
            items_to_return = request.data.get('items', [])
            refund_method = request.data.get('refund_method', 'CASH')
            reason = request.data.get('reason', '')

            if not items_to_return:
                return Response({'error': 'No items specified for return'}, status=status.HTTP_400_BAD_REQUEST)

            sales_return = CheckoutService.process_return(
                user=request.user,
                sale_id=pk,
                items_to_return=items_to_return,
                refund_method=refund_method,
                reason=reason
            )

            return Response(SalesReturnSerializer(sales_return).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': f'Return processing failed: {str(e)}'}, status=status.HTTP_400_BAD_REQUEST)

class SalesReturnViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SalesReturn.objects.all().order_by('-date_time')
    serializer_class = SalesReturnSerializer
    permission_classes = [permissions.IsAuthenticated]
