import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Truck, Plus, Eye, X } from 'lucide-react';

export const PurchasesPage = () => {
  const { shopSettings, showToast } = useShop();
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);

  // New PO Modal State
  const [showModal, setShowModal] = useState(false);
  const [poSupplier, setPoSupplier] = useState('');
  const [poInvoice, setPoInvoice] = useState('');
  const [poDate, setPoDate] = useState(new Date().toISOString().split('T')[0]);
  const [poItems, setPoItems] = useState([]);

  useEffect(() => {
    fetchPurchasesData();
  }, []);

  const fetchPurchasesData = async () => {
    try {
      const [purRes, supRes, varRes] = await Promise.all([
        client.get('/procurement/purchases/'),
        client.get('/suppliers/suppliers/'),
        client.get('/catalog/variants/')
      ]);
      setPurchases(purRes.data.results || purRes.data);
      setSuppliers(supRes.data.results || supRes.data);
      setVariants(varRes.data.results || varRes.data);
    } catch (err) {
      console.error('Failed to load purchases:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItemToPO = (variantId) => {
    const v = variants.find((item) => item.id === parseInt(variantId));
    if (!v) return;
    setPoItems((prev) => [
      ...prev,
      {
        variant_id: v.id,
        product_name: v.product_name,
        size_name: v.size_name,
        color_name: v.color_name,
        quantity: 10,
        purchase_price: parseFloat(v.purchase_price || 0),
        gst_percent: 5.0
      }
    ]);
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    if (poItems.length === 0) {
      showToast('Add at least 1 item to the purchase order', 'error');
      return;
    }

    try {
      const payload = {
        supplier: parseInt(poSupplier),
        invoice_number: poInvoice,
        purchase_date: poDate,
        items: poItems.map((item) => ({
          variant_id: item.variant_id,
          quantity: parseInt(item.quantity),
          purchase_price: parseFloat(item.purchase_price),
          gst_percent: parseFloat(item.gst_percent)
        }))
      };

      await client.post('/procurement/purchases/', payload);
      showToast('Purchase Order created & Inventory Restocked!', 'success');
      setShowModal(false);
      fetchPurchasesData();
    } catch (err) {
      showToast('Failed to create purchase order', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Purchase Orders & Stock In</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Receive stock shipments from suppliers</p>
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
          <Plus size={18} /> Record New Purchase
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Supplier Invoice #</th>
              <th style={{ padding: '12px' }}>Supplier</th>
              <th style={{ padding: '12px' }}>Date</th>
              <th style={{ padding: '12px' }}>Grand Total</th>
              <th style={{ padding: '12px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {purchases.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>{p.invoice_number}</td>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{p.supplier_name}</td>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{p.purchase_date}</td>
                <td style={{ padding: '14px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                  {shopSettings.currency_symbol} {parseFloat(p.grand_total).toFixed(2)}
                </td>
                <td style={{ padding: '14px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)', fontSize: '12px', fontWeight: '600' }}>
                    {p.payment_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: New Purchase */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '600px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Create Purchase Order & Receive Stock</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePO} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Supplier</label>
                  <select required value={poSupplier} onChange={(e) => setPoSupplier(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}>
                    <option value="">Select Supplier</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Supplier Invoice #</label>
                  <input type="text" required value={poInvoice} onChange={(e) => setPoInvoice(e.target.value)} placeholder="INV-2026-99" style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Purchase Date</label>
                  <input type="date" required value={poDate} onChange={(e) => setPoDate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px', display: 'block' }}>Add Apparel Item to PO</label>
                <select onChange={(e) => { handleAddItemToPO(e.target.value); e.target.value = ''; }} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}>
                  <option value="">Select Variant to Add...</option>
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>{v.product_name} ({v.size_name}/{v.color_name})</option>
                  ))}
                </select>
              </div>

              {/* Items List */}
              <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {poItems.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '12px' }}>{item.product_name} ({item.size_name}/{item.color_name})</div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input type="number" value={item.quantity} onChange={(e) => { const val = e.target.value; setPoItems(prev => prev.map((it, i) => i === idx ? { ...it, quantity: val } : it)); }} style={{ width: '60px', padding: '4px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: '#fff' }} />
                      <input type="number" step="0.01" value={item.purchase_price} onChange={(e) => { const val = e.target.value; setPoItems(prev => prev.map((it, i) => i === idx ? { ...it, purchase_price: val } : it)); }} style={{ width: '80px', padding: '4px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: '#fff' }} />
                    </div>
                  </div>
                ))}
              </div>

              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
                Submit Purchase & Restock Stock Automatically
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
