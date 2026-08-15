import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Users, Plus, X } from 'lucide-react';

export const SuppliersPage = () => {
  const { shopSettings, showToast } = useShop();
  const [suppliers, setSuppliers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newSupplier, setNewSupplier] = useState({ name: '', company_name: '', phone: '', email: '', gst_number: '' });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const res = await client.get('/suppliers/suppliers/');
      setSuppliers(res.data.results || res.data);
    } catch (err) {
      console.error('Failed to load suppliers:', err);
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    try {
      const res = await client.post('/suppliers/suppliers/', newSupplier);
      setSuppliers([res.data, ...suppliers]);
      setShowModal(false);
      setNewSupplier({ name: '', company_name: '', phone: '', email: '', gst_number: '' });
      showToast('Supplier added successfully', 'success');
    } catch (err) {
      showToast('Failed to add supplier', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Supplier Directory</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Manage apparel manufacturers, distributors, and wholesalers</p>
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
          <Plus size={18} /> Add Supplier
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Supplier Name</th>
              <th style={{ padding: '12px' }}>Company</th>
              <th style={{ padding: '12px' }}>Phone</th>
              <th style={{ padding: '12px' }}>Email</th>
              <th style={{ padding: '12px' }}>GSTIN</th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{s.name}</td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{s.company_name || 'Individual'}</td>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{s.phone}</td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{s.email || 'N/A'}</td>
                <td style={{ padding: '14px', fontFamily: 'var(--font-mono)' }}>{s.gst_number || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: New Supplier */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '420px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Add Supplier</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateSupplier} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Contact Name</label>
                <input type="text" required value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Company Name</label>
                <input type="text" value={newSupplier.company_name} onChange={(e) => setNewSupplier({ ...newSupplier, company_name: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Phone Number</label>
                <input type="text" required value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>GSTIN</label>
                <input type="text" value={newSupplier.gst_number} onChange={(e) => setNewSupplier({ ...newSupplier, gst_number: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer', marginTop: '6px' }}>
                Save Supplier
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
