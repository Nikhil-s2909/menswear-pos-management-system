from django.urls import path
from .views import dashboard_stats, profit_loss_report, export_csv_report

urlpatterns = [
    path('dashboard/', dashboard_stats, name='dashboard_stats'),
    path('profit_loss/', profit_loss_report, name='profit_loss_report'),
    path('export_csv/', export_csv_report, name='export_csv_report'),
]
