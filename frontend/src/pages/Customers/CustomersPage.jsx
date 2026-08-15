import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Users, Search, Plus, X } from 'lucide-react';

export const CustomersPage = () => {
  const { shopSettings, showToast } = useShop();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', address: '' });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await client.get('/crm/customers/');
      setCustomers(res.data.results || res.data);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      const res = await client.post('/crm/customers/', newCust);
      setCustomers([res.data, ...customers]);
      setShowModal(false);
      setNewCust({ name: '', phone: '', email: '', address: '' });
      showToast('Customer created', 'success');
    } catch (err) {
      showToast('Failed to create customer', 'error');
    }
  };

  const filtered = customers.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Customer Directory</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>View customer purchasing power, visit count, and total spend</p>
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
          <Plus size={18} /> Register Customer
        </button>
      </div>

      <div style={{ position: 'relative', maxWidth: '400px' }}>
        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', padding: '10px 10px 10px 38px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: '#fff', outline: 'none' }}
        />
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Customer Name</th>
              <th style={{ padding: '12px' }}>Phone Number</th>
              <th style={{ padding: '12px' }}>Total Purchases</th>
              <th style={{ padding: '12px' }}>Total Spend</th>
              <th style={{ padding: '12px' }}>Joined Date</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{c.name}</td>
                <td style={{ padding: '14px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{c.phone}</td>
                <td style={{ padding: '14px', fontWeight: '600' }}>{c.total_purchases_count} Bills</td>
                <td style={{ padding: '14px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                  {shopSettings.currency_symbol} {parseFloat(c.total_spent).toFixed(2)}
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: New Customer */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '400px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Add Customer</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Customer Name</label>
                <input type="text" required value={newCust.name} onChange={(e) => setNewCust({ ...newCust, name: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Mobile Phone</label>
                <input type="text" required value={newCust.phone} onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Email Address</label>
                <input type="email" value={newCust.email} onChange={(e) => setNewCust({ ...newCust, email: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer', marginTop: '6px' }}>
                Save Customer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
