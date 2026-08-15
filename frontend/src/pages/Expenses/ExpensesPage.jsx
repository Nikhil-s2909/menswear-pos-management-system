import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { DollarSign, Plus, X } from 'lucide-react';

export const ExpensesPage = () => {
  const { shopSettings, showToast } = useShop();
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newExp, setNewExp] = useState({
    category: '',
    title: '',
    amount: '',
    payment_method: 'CASH',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const [expRes, catRes] = await Promise.all([
        client.get('/expenses/expenses/'),
        client.get('/expenses/categories/')
      ]);
      setExpenses(expRes.data.results || expRes.data);
      setCategories(catRes.data.results || catRes.data);

      // Seed categories if empty
      if ((catRes.data.results || catRes.data).length === 0) {
        const defaultCats = ['Electricity', 'Rent', 'Staff Salaries', 'Transport', 'Maintenance', 'Tea & Refreshments'];
        for (const name of defaultCats) {
          await client.post('/expenses/categories/', { name });
        }
        const updatedCatRes = await client.get('/expenses/categories/');
        setCategories(updatedCatRes.data.results || updatedCatRes.data);
      }
    } catch (err) {
      console.error('Failed to load expenses:', err);
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    try {
      const res = await client.post('/expenses/expenses/', newExp);
      setExpenses([res.data, ...expenses]);
      setShowModal(false);
      setNewExp({ category: '', title: '', amount: '', payment_method: 'CASH', date: new Date().toISOString().split('T')[0], notes: '' });
      showToast('Expense recorded successfully', 'success');
    } catch (err) {
      showToast('Failed to record expense', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Store Expense Manager</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Track operational expenses like rent, electricity, salaries & transport</p>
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
          <Plus size={18} /> Record Expense
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Date</th>
              <th style={{ padding: '12px' }}>Title / Description</th>
              <th style={{ padding: '12px' }}>Category</th>
              <th style={{ padding: '12px' }}>Payment Mode</th>
              <th style={{ padding: '12px' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{e.date}</td>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{e.title}</td>
                <td style={{ padding: '14px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(245, 158, 11, 0.15)', color: 'var(--accent-amber)', fontSize: '12px', fontWeight: '600' }}>
                    {e.category_name}
                  </span>
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{e.payment_method}</td>
                <td style={{ padding: '14px', fontWeight: '700', color: 'var(--accent-rose)' }}>
                  {shopSettings.currency_symbol} {parseFloat(e.amount).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: New Expense */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '420px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Record Expense</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateExpense} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Category</label>
                <select required value={newExp.category} onChange={(e) => setNewExp({ ...newExp, category: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}>
                  <option value="">Select Expense Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Expense Description</label>
                <input type="text" required value={newExp.title} onChange={(e) => setNewExp({ ...newExp, title: e.target.value })} placeholder="e.g. Shop Electricity Bill July" style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Amount ({shopSettings.currency_symbol})</label>
                <input type="number" step="0.01" required value={newExp.amount} onChange={(e) => setNewExp({ ...newExp, amount: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Payment Mode</label>
                <select value={newExp.payment_method} onChange={(e) => setNewExp({ ...newExp, payment_method: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>

              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer', marginTop: '6px' }}>
                Save Expense Record
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
