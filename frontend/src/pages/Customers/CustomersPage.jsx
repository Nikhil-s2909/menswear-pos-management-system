import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Users, Search, Plus, X, History, ShoppingBag, Phone, Mail, MapPin, Printer, FileText, ChevronRight } from 'lucide-react';

export const CustomersPage = () => {
  const { shopSettings, showToast } = useShop();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  
  // Register Customer Modal State
  const [showModal, setShowModal] = useState(false);
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', address: '', notes: '' });

  // Customer History View Modal State
  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [customerHistoryData, setCustomerHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Selected Receipt Invoice View Modal State
  const [selectedInvoice, setSelectedInvoice] = useState(null);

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
      setNewCust({ name: '', phone: '', email: '', address: '', notes: '' });
      showToast(`Customer ${res.data.name} registered!`, 'success');
    } catch (err) {
      console.error('Create customer failed:', err);
      const errMsg = err.response?.data?.phone?.[0] || err.response?.data?.detail || 'Failed to create customer';
      showToast(errMsg, 'error');
    }
  };

  const handleViewHistory = async (cust) => {
    setHistoryCustomer(cust);
    setLoadingHistory(true);
    setCustomerHistoryData(null);
    try {
      const res = await client.get(`/crm/customers/${cust.id}/history/`);
      setCustomerHistoryData(res.data);
    } catch (err) {
      console.error('Failed to load customer history:', err);
      showToast('Error loading purchase history', 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  const filtered = customers.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Customer Directory & History</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>View customer purchasing power, visit count, phone numbers, and past invoice receipts</p>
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
            gap: '8px',
            boxShadow: 'var(--shadow-glow)'
          }}
        >
          <Plus size={18} /> Register Customer
        </button>
      </div>

      <div style={{ position: 'relative', maxWidth: '400px' }}>
        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Search by name or phone number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 10px 10px 38px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: '#fff',
            outline: 'none',
            fontSize: '14px'
          }}
        />
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Customer Name</th>
              <th style={{ padding: '12px' }}>Phone Number</th>
              <th style={{ padding: '12px' }}>Email</th>
              <th style={{ padding: '12px' }}>Total Purchases</th>
              <th style={{ padding: '12px' }}>Total Spend</th>
              <th style={{ padding: '12px' }}>Joined Date</th>
              <th style={{ padding: '12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>{c.name}</td>
                <td style={{ padding: '14px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontWeight: '600' }}>
                  📞 {c.phone}
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{c.email || 'N/A'}</td>
                <td style={{ padding: '14px', fontWeight: '600' }}>{c.total_purchases_count || 0} Bills</td>
                <td style={{ padding: '14px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
                  {shopSettings.currency_symbol} {parseFloat(c.total_spent || 0).toFixed(2)}
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{new Date(c.created_at).toLocaleDateString()}</td>
                <td style={{ padding: '14px' }}>
                  <button
                    onClick={() => handleViewHistory(c)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-tertiary)',
                      border: 'none',
                      color: 'var(--accent-primary)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    <History size={15} /> View History
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: Register Customer */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '420px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Register New Customer</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Full Name *</label>
                <input type="text" required value={newCust.name} onChange={(e) => setNewCust({ ...newCust, name: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Mobile Phone Number *</label>
                <input type="text" required value={newCust.phone} onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Email Address (Optional)</label>
                <input type="email" value={newCust.email} onChange={(e) => setNewCust({ ...newCust, email: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Address (Optional)</label>
                <input type="text" value={newCust.address} onChange={(e) => setNewCust({ ...newCust, address: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
              </div>
              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer', marginTop: '6px' }}>
                Save Customer Record
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Customer Purchase History */}
      {historyCustomer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '750px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  Customer Profile & Purchase History
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                  {historyCustomer.name} (Phone: {historyCustomer.phone})
                </p>
              </div>
              <button onClick={() => setHistoryCustomer(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={22} />
              </button>
            </div>

            {/* Customer Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
              <div style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Spend</div>
                <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
                  {shopSettings.currency_symbol} {parseFloat(historyCustomer.total_spent || 0).toFixed(2)}
                </div>
              </div>
              <div style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Purchases</div>
                <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--accent-primary)' }}>
                  {historyCustomer.total_purchases_count || 0} Bills
                </div>
              </div>
              <div style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Email / Address</div>
                <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {historyCustomer.email || historyCustomer.address || 'N/A'}
                </div>
              </div>
            </div>

            {/* History Sales Table */}
            <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '10px' }}>Past Invoices & Receipts</h4>

            {loadingHistory ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading purchase history...</div>
            ) : customerHistoryData?.sales?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {customerHistoryData.sales.map((sale) => (
                  <div
                    key={sale.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-primary)' }}>
                          Invoice #{sale.invoice_number}
                        </span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '12px' }}>
                          {new Date(sale.date_time).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '16px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
                          {shopSettings.currency_symbol} {parseFloat(sale.grand_total).toFixed(2)}
                        </span>
                        <button
                          onClick={() => setSelectedInvoice(sale)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--accent-indigo)',
                            color: '#fff',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <FileText size={13} /> View Invoice
                        </button>
                      </div>
                    </div>

                    {/* Items List */}
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {sale.items?.map((item) => (
                        <span
                          key={item.id}
                          style={{
                            background: 'var(--bg-card)',
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-color)'
                          }}
                        >
                          {item.product_name} ({item.size_name}/{item.color_name}) x{item.quantity} - {shopSettings.currency_symbol}{parseFloat(item.total_price).toFixed(2)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No past purchase history found for this customer.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Single Detailed Invoice Receipt View */}
      {selectedInvoice && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '400px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Invoice #{selectedInvoice.invoice_number}</h3>
              <button onClick={() => setSelectedInvoice(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
              <div>Date: {new Date(selectedInvoice.date_time).toLocaleString()}</div>
              <div>Customer: {selectedInvoice.customer_name || 'Walk-in'} ({selectedInvoice.customer_phone || ''})</div>
              <div>Cashier: {selectedInvoice.cashier_name}</div>
            </div>

            <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse', textAlign: 'left', marginBottom: '12px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '6px' }}>Item</th>
                  <th style={{ padding: '6px' }}>Qty</th>
                  <th style={{ padding: '6px', textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedInvoice.items?.map((it) => (
                  <tr key={it.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '6px' }}>{it.product_name} ({it.size_name}/{it.color_name})</td>
                    <td style={{ padding: '6px' }}>{it.quantity}</td>
                    <td style={{ padding: '6px', textAlign: 'right' }}>{shopSettings.currency_symbol}{parseFloat(it.total_price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ fontSize: '13px', fontWeight: '800', textAlign: 'right', color: 'var(--accent-emerald)', marginBottom: '16px' }}>
              Grand Total: {shopSettings.currency_symbol} {parseFloat(selectedInvoice.grand_total).toFixed(2)}
            </div>

            <button
              onClick={() => window.print()}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-primary)',
                color: '#fff',
                border: 'none',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Printer size={16} /> Print Thermal Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomersPage;
