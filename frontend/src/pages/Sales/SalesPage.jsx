import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Receipt, Eye, RotateCcw, X, Printer } from 'lucide-react';

export const SalesPage = () => {
  const { shopSettings, showToast } = useShop();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  // Invoice Details Modal & Return Modal
  const [selectedSale, setSelectedSale] = useState(null);
  const [returnModalSale, setReturnModalSale] = useState(null);
  const [returnItems, setReturnItems] = useState({});
  const [returnReason, setReturnReason] = useState('');

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      const res = await client.get('/pos/sales/');
      setSales(res.data.results || res.data);
    } catch (err) {
      console.error('Failed to load sales history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    const items = Object.entries(returnItems)
      .filter(([_, qty]) => parseInt(qty) > 0)
      .map(([sale_item_id, qty]) => ({
        sale_item_id: parseInt(sale_item_id),
        quantity: parseInt(qty)
      }));

    if (items.length === 0) {
      showToast('Please select at least 1 item to return', 'error');
      return;
    }

    try {
      await client.post(`/pos/sales/${returnModalSale.id}/process_return/`, {
        items: items,
        refund_method: 'CASH',
        reason: returnReason
      });
      showToast('Sales return recorded & stock restocked!', 'success');
      setReturnModalSale(null);
      setReturnItems({});
      fetchSales();
    } catch (err) {
      showToast('Failed to process return', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Sales History & Invoices</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>View all completed bills, receipts, and process refunds</p>
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Invoice #</th>
              <th style={{ padding: '12px' }}>Date / Time</th>
              <th style={{ padding: '12px' }}>Cashier</th>
              <th style={{ padding: '12px' }}>Customer</th>
              <th style={{ padding: '12px' }}>Grand Total</th>
              <th style={{ padding: '12px' }}>Payment Status</th>
              <th style={{ padding: '12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '700', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
                  {s.invoice_number}
                </td>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{new Date(s.date_time).toLocaleString()}</td>
                <td style={{ padding: '14px' }}>{s.cashier_name}</td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{s.customer_name || 'Walk-in'}</td>
                <td style={{ padding: '14px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                  {shopSettings.currency_symbol} {parseFloat(s.grand_total).toFixed(2)}
                </td>
                <td style={{ padding: '14px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)', fontSize: '12px', fontWeight: '600' }}>
                    {s.payment_status}
                  </span>
                </td>
                <td style={{ padding: '14px', display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => setSelectedSale(s)}
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                  >
                    <Eye size={14} /> View
                  </button>
                  <button
                    onClick={() => {
                      setReturnModalSale(s);
                      setReturnItems({});
                    }}
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-md)', background: 'rgba(239, 68, 68, 0.15)', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                  >
                    <RotateCcw size={14} /> Return
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: View Invoice Details */}
      {selectedSale && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '520px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Invoice Details #{selectedSale.invoice_number}</h3>
              <button onClick={() => setSelectedSale(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
              <div>Date: <strong>{new Date(selectedSale.date_time).toLocaleString()}</strong></div>
              <div>Cashier: <strong>{selectedSale.cashier_name}</strong></div>
              <div>Customer: <strong>{selectedSale.customer_name || 'Walk-in'}</strong></div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '8px' }}>Item</th>
                  <th style={{ padding: '8px' }}>Qty</th>
                  <th style={{ padding: '8px' }}>Price</th>
                  <th style={{ padding: '8px' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedSale.items?.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '8px', fontWeight: '600' }}>{item.product_name} ({item.size_name}/{item.color_name})</td>
                    <td style={{ padding: '8px' }}>{item.quantity}</td>
                    <td style={{ padding: '8px' }}>{shopSettings.currency_symbol} {parseFloat(item.unit_price).toFixed(2)}</td>
                    <td style={{ padding: '8px', fontWeight: '700' }}>{shopSettings.currency_symbol} {parseFloat(item.total_price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: '16px', textAlign: 'right', fontSize: '16px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
              Grand Total: {shopSettings.currency_symbol} {parseFloat(selectedSale.grand_total).toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Process Sales Return */}
      {returnModalSale && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '520px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Return Items for #{returnModalSale.invoice_number}</h3>
              <button onClick={() => setReturnModalSale(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {returnModalSale.items?.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '600' }}>{item.product_name} ({item.size_name}/{item.color_name})</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Original Qty: {item.quantity}</div>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={item.quantity}
                    placeholder="Return Qty"
                    value={returnItems[item.id] || ''}
                    onChange={(e) => setReturnItems({ ...returnItems, [item.id]: e.target.value })}
                    style={{ width: '90px', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: '#fff' }}
                  />
                </div>
              ))}

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Reason for Return</label>
                <input
                  type="text"
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="Defective, wrong size exchange, etc."
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}
                />
              </div>

              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-rose)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
                Confirm Refund & Restock Items
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
