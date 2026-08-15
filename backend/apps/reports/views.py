import csv
from datetime import datetime, date, timedelta
from decimal import Decimal
from django.db.models import Sum, Count, F, Q, ExpressionWrapper, DecimalField
from django.utils import timezone
from django.http import HttpResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework import permissions, status
from rest_framework.response import Response

from sales.models import Sale, SaleItem, Payment, SalesReturn
from products.models import Product, ProductVariant
from customers.models import Customer
from expenses.models import Expense
from accounts.permissions import IsManagerUserRole

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def dashboard_stats(request):
    today = date.today()
    today_start = timezone.make_aware(datetime.combine(today, datetime.min.time()))

    # Sales Today
    today_sales = Sale.objects.filter(date_time__gte=today_start)
    sales_total = today_sales.aggregate(total=Sum('grand_total'))['total'] or Decimal('0.00')
    bills_count = today_sales.count()

    # Product Metrics
    total_products = Product.objects.filter(is_active=True).count()
    low_stock_variants = ProductVariant.objects.filter(is_active=True, stock_quantity__lte=F('product__min_stock_level')).count()

    # Customer Metrics
    total_customers = Customer.objects.count()

    # Payments Breakdown Today
    payment_stats = Payment.objects.filter(sale__date_time__gte=today_start).values('payment_method').annotate(total=Sum('amount'))
    pm_dict = {'CASH': 0.00, 'UPI': 0.00, 'CARD': 0.00, 'BANK_TRANSFER': 0.00}
    for item in payment_stats:
        pm_dict[item['payment_method']] = float(item['total'])

    # Estimated Profit Today (Revenue - Cost of Goods Sold)
    today_items = SaleItem.objects.filter(sale__date_time__gte=today_start)
    cogs = Decimal('0.00')
    for item in today_items:
        cost = item.product_variant.purchase_price * item.quantity
        cogs += cost

    today_expenses = Expense.objects.filter(date=today).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    estimated_profit = sales_total - cogs - today_expenses

    # Recent 5 Transactions
    recent_sales = list(today_sales[:5].values('id', 'invoice_number', 'grand_total', 'date_time', 'customer__name'))

    # Top Selling Products
    top_products = list(
        SaleItem.objects.values('product_variant__product__name')
        .annotate(total_qty=Sum('quantity'), total_revenue=Sum('total_price'))
        .order_by('-total_qty')[:5]
    )

    return Response({
        'today_sales': float(sales_total),
        'bills_count': bills_count,
        'total_products': total_products,
        'low_stock_variants': low_stock_variants,
        'total_customers': total_customers,
        'estimated_profit': float(estimated_profit),
        'payments': pm_dict,
        'recent_sales': recent_sales,
        'top_products': top_products,
    })

@api_view(['GET'])
@permission_classes([IsManagerUserRole])
def profit_loss_report(request):
    start_date = request.query_params.get('start_date')
    end_date = request.query_params.get('end_date')

    sales_qs = Sale.objects.all()
    expense_qs = Expense.objects.all()

    if start_date and end_date:
        sales_qs = sales_qs.filter(date_time__date__range=[start_date, end_date])
        expense_qs = expense_qs.filter(date__range=[start_date, end_date])

    total_revenue = sales_qs.aggregate(total=Sum('grand_total'))['total'] or Decimal('0.00')
    total_discounts = sales_qs.aggregate(total=Sum('discount_amount'))['total'] or Decimal('0.00')
    total_expenses = expense_qs.aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

    # Compute COGS
    cogs = Decimal('0.00')
    items = SaleItem.objects.filter(sale__in=sales_qs)
    for item in items:
        cogs += item.product_variant.purchase_price * item.quantity

    gross_profit = total_revenue - cogs
    net_profit = gross_profit - total_expenses

    return Response({
        'total_revenue': float(total_revenue),
        'cogs': float(cogs),
        'total_discounts': float(total_discounts),
        'gross_profit': float(gross_profit),
        'total_expenses': float(total_expenses),
        'net_profit': float(net_profit),
    })

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def export_csv_report(request):
    report_type = request.query_params.get('type', 'sales')
    response = HttpResponse(content_type='text/csv')

    if report_type == 'sales':
        response['Content-Disposition'] = 'attachment; filename="sales_report.csv"'
        writer = csv.writer(response)
        writer.writerow(['Invoice Number', 'Date', 'Cashier', 'Customer', 'Grand Total', 'Payment Status'])
        sales = Sale.objects.all().order_by('-date_time')
        for sale in sales:
            writer.writerow([
                sale.invoice_number,
                sale.date_time.strftime('%Y-%m-%d %H:%M'),
                sale.cashier.username,
                sale.customer.name if sale.customer else 'Walk-in Customer',
                sale.grand_total,
                sale.payment_status
            ])
    elif report_type == 'inventory':
        response['Content-Disposition'] = 'attachment; filename="inventory_valuation.csv"'
        writer = csv.writer(response)
        writer.writerow(['Product Name', 'SKU', 'Barcode', 'Size', 'Color', 'Stock Qty', 'Purchase Cost', 'Selling Price', 'Total Valuation'])
        variants = ProductVariant.objects.filter(is_active=True).order_by('product__name')
        for v in variants:
            writer.writerow([
                v.product.name, v.sku, v.barcode, v.size.name, v.color.name,
                v.stock_quantity, v.purchase_price, v.selling_price,
                float(v.stock_quantity * v.purchase_price)
            ])

    return response
