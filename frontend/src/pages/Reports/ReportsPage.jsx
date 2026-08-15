import React, { useState, useEffect } from 'react';
import client, { API_BASE_URL } from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { BarChart3, Download, TrendingUp, DollarSign, Calendar } from 'lucide-react';

export const ReportsPage = () => {
  const { shopSettings, showToast } = useShop();
  const [plData, setPlData] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchPL();
  }, []);

  const fetchPL = async () => {
    try {
      let url = '/analytics/profit_loss/';
      if (startDate && endDate) {
        url += `?start_date=${startDate}&end_date=${endDate}`;
      }
      const res = await client.get(url);
      setPlData(res.data);
    } catch (err) {
      console.error('Failed to load profit loss report:', err);
    }
  };

  const handleExportCSV = (type) => {
    const token = localStorage.getItem('mw_access_token');
    const downloadUrl = `${API_BASE_URL}/analytics/export_csv/?type=${type}`;

    // Download via link
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', `${type}_report.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast(`Exporting ${type} CSV report...`, 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Financial Reports & Analytics</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>View store profitability, COGS, expenses, and download CSV ledgers</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => handleExportCSV('sales')}
            style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600', fontSize: '13px' }}
          >
            <Download size={16} /> Export Sales CSV
          </button>
          <button
            onClick={() => handleExportCSV('inventory')}
            style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600', fontSize: '13px' }}
          >
            <Download size={16} /> Export Stock Valuation CSV
          </button>
        </div>
      </div>

      {/* Date Filter */}
      <div className="glass-panel" style={{ padding: '16px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={18} color="var(--text-muted)" />
          <span style={{ fontSize: '13px', fontWeight: '600' }}>Filter Date Range:</span>
        </div>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
        <span>to</span>
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
        <button onClick={fetchPL} style={{ padding: '6px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
          Apply Filter
        </button>
      </div>

      {/* Profit & Loss Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Total Sales Revenue</span>
          <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--accent-emerald)', marginTop: '4px' }}>
            {shopSettings.currency_symbol} {plData?.total_revenue?.toFixed(2) || '0.00'}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Cost of Goods Sold (COGS)</span>
          <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-muted)', marginTop: '4px' }}>
            {shopSettings.currency_symbol} {plData?.cogs?.toFixed(2) || '0.00'}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Store Expenses</span>
          <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--accent-rose)', marginTop: '4px' }}>
            {shopSettings.currency_symbol} {plData?.total_expenses?.toFixed(2) || '0.00'}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', background: 'rgba(16, 185, 129, 0.1)' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--accent-emerald)' }}>Estimated Net Profit</span>
          <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-emerald)', marginTop: '4px' }}>
            {shopSettings.currency_symbol} {plData?.net_profit?.toFixed(2) || '0.00'}
          </div>
        </div>
      </div>
    </div>
  );
};
