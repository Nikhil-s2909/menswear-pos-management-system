import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import {
  DollarSign,
  Receipt,
  Shirt,
  AlertTriangle,
  Users,
  TrendingUp,
  CreditCard,
  QrCode,
  CheckCircle,
  Package
} from 'lucide-react';

export const DashboardPage = () => {
  const { shopSettings } = useShop();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await client.get('/analytics/dashboard/');
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '24px', color: 'var(--text-primary)' }}>Loading dashboard metrics...</div>;
  }

  const statCards = [
    { title: "Today's Total Sales", value: `${shopSettings.currency_symbol} ${stats?.today_sales?.toFixed(2) || '0.00'}`, icon: DollarSign, color: 'var(--accent-emerald)', bg: 'rgba(16, 185, 129, 0.12)' },
    { title: "Today's Bills", value: stats?.bills_count || 0, icon: Receipt, color: 'var(--accent-primary)', bg: 'rgba(37, 99, 235, 0.12)' },
    { title: "Today's Profit Estimate", value: `${shopSettings.currency_symbol} ${stats?.estimated_profit?.toFixed(2) || '0.00'}`, icon: TrendingUp, color: 'var(--accent-amber)', bg: 'rgba(245, 158, 11, 0.12)' },
    { title: "Low Stock Alert", value: stats?.low_stock_variants || 0, icon: AlertTriangle, color: 'var(--accent-rose)', bg: 'rgba(239, 68, 68, 0.12)' },
    { title: "Total Products", value: stats?.total_products || 0, icon: Shirt, color: 'var(--accent-indigo)', bg: 'rgba(99, 102, 241, 0.12)' },
    { title: "Total Customers", value: stats?.total_customers || 0, icon: Users, color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.12)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Store Overview Dashboard</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Real-time shop operations & sales metrics</p>
      </div>

      {/* Top Metrics Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '20px',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                gap: '16px'
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: 'var(--radius-md)',
                  background: card.bg,
                  color: card.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Icon size={24} />
              </div>

              <div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                  {card.title}
                </span>
                <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment Method Breakdown & Top Products */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Payment Methods */}
        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: 'var(--text-primary)' }}>
            Payment Modes Breakdown (Today)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <DollarSign size={18} color="var(--accent-emerald)" />
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Cash Sales</span>
              </div>
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                {shopSettings.currency_symbol} {stats?.payments?.CASH?.toFixed(2) || '0.00'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <QrCode size={18} color="var(--accent-indigo)" />
                <span style={{ fontSize: '14px', fontWeight: '600' }}>UPI / QR Sales</span>
              </div>
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent-indigo)' }}>
                {shopSettings.currency_symbol} {stats?.payments?.UPI?.toFixed(2) || '0.00'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CreditCard size={18} color="var(--accent-amber)" />
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Card Sales</span>
              </div>
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent-amber)' }}>
                {shopSettings.currency_symbol} {stats?.payments?.CARD?.toFixed(2) || '0.00'}
              </span>
            </div>
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: 'var(--text-primary)' }}>
            Top Selling Products
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {stats?.top_products?.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No sales recorded today yet.</p>
            ) : (
              stats?.top_products?.map((tp, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Package size={16} color="var(--accent-primary)" />
                    <span style={{ fontSize: '13px', fontWeight: '600' }}>{tp.product_variant__product__name}</span>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                    {tp.total_qty} Sold ({shopSettings.currency_symbol}{tp.total_revenue?.toFixed(2)})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
