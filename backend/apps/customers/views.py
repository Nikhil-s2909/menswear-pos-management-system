from rest_framework import viewsets, permissions, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Customer
from .serializers import CustomerSerializer
from sales.serializers import SaleSerializer

class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all().order_by('-created_at')
    serializer_class = CustomerSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'phone', 'email']

    @action(detail=False, methods=['get'])
    def by_phone(self, request):
        phone = request.query_params.get('phone', '').strip()
        if not phone:
            return Response({'error': 'Phone number parameter required'}, status=status.HTTP_400_BAD_REQUEST)
        customer = Customer.objects.filter(phone=phone).first()
        if customer:
            return Response(CustomerSerializer(customer).data)
        return Response({'found': False}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        customer = self.get_object()
        sales = customer.sales.all().order_by('-date_time')
        sales_data = SaleSerializer(sales, many=True).data
        return Response({
            'customer': CustomerSerializer(customer).data,
            'total_spent': customer.total_spent,
            'total_purchases_count': customer.total_purchases_count,
            'sales': sales_data
        })
