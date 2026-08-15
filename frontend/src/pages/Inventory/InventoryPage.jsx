import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Boxes, ArrowUpRight, ArrowDownLeft, RefreshCw, AlertTriangle, Plus, X } from 'lucide-react';

export const InventoryPage = () => {
  const { shopSettings, showToast } = useShop();
  const [logs, setLogs] = useState([]);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Stock Adjustment Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [newQty, setNewQty] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const fetchInventoryData = async () => {
    try {
      const [logsRes, varRes] = await Promise.all([
        client.get('/inventory/logs/'),
        client.get('/catalog/variants/')
      ]);
      setLogs(logsRes.data.results || logsRes.data);
      setVariants(varRes.data.results || varRes.data);
    } catch (err) {
      console.error('Failed to load inventory logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStockAdjustment = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        variant_id: selectedVariantId,
        new_quantity: parseInt(newQty),
        notes: reason
      };
      await client.post('/inventory/logs/adjust_stock/', payload);
      showToast('Stock quantity updated & movement logged!', 'success');
      setShowModal(false);
      fetchInventoryData();
    } catch (err) {
      showToast('Failed to adjust stock', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Inventory Stock & Audit Ledger</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Track all stock ins, stock outs, sales deductions, and adjustments</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          style={{
            padding: '12px 18px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-primary)',
            color: '#ffffff',
            border: 'none',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <RefreshCw size={18} /> Manual Stock Adjustment
        </button>
      </div>

      {/* Audit Log Table */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Date/Time</th>
              <th style={{ padding: '12px' }}>Product Variant</th>
              <th style={{ padding: '12px' }}>SKU</th>
              <th style={{ padding: '12px' }}>Movement Type</th>
              <th style={{ padding: '12px' }}>Qty Change</th>
              <th style={{ padding: '12px' }}>Reference</th>
              <th style={{ padding: '12px' }}>User</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleString()}</td>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>
                  {log.product_name} ({log.size_name}/{log.color_name})
                </td>
                <td style={{ padding: '14px', fontFamily: 'var(--font-mono)' }}>{log.sku}</td>
                <td style={{ padding: '14px' }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-full)',
                      background: log.quantity_change > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      color: log.quantity_change > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    {log.movement_type}
                  </span>
                </td>
                <td style={{ padding: '14px', fontWeight: '700', color: log.quantity_change > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                  {log.quantity_change > 0 ? `+${log.quantity_change}` : log.quantity_change}
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{log.reference_id || 'N/A'}</td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{log.user_name || 'System'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stock Adjustment Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '450px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Stock Adjustment</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleStockAdjustment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Select Product Variant</label>
                <select
                  required
                  value={selectedVariantId}
                  onChange={(e) => setSelectedVariantId(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="">Select Variant</option>
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.product_name} ({v.size_name}/{v.color_name}) - Current Stock: {v.stock_quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>New Actual Stock Quantity</label>
                <input
                  type="number"
                  required
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Adjustment Notes/Reason</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Damaged stock, stock count correction, etc."
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
                Save Adjustment & Log
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
