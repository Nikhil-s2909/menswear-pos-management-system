import React, { useState, useEffect } from 'react';
import client, { API_BASE_URL } from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Settings, Download, Upload, Save, ShieldCheck } from 'lucide-react';

export const SettingsPage = () => {
  const { shopSettings, setShopSettings, showToast } = useShop();
  const [formData, setFormData] = useState(shopSettings);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await client.get('/settings/config/');
      setFormData(res.data);
      setShopSettings(res.data);
    } catch (err) {
      console.error('Failed to load settings:', err);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await client.put('/settings/config/1/', formData);
      setShopSettings(res.data);
      showToast('Shop configuration saved!', 'success');
    } catch (err) {
      showToast('Failed to update shop settings', 'error');
    }
  };

  const handleDownloadBackup = () => {
    const token = localStorage.getItem('mw_access_token');
    const downloadUrl = `${API_BASE_URL}/settings/backup/`;

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', 'menswear_backup.sqlite3');
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Downloading database backup file...', 'info');
  };

  const handleRestoreDatabase = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.confirm('WARNING: Restoring the database will replace all current shop data with the uploaded file. Proceed?')) {
      return;
    }

    setRestoring(true);
    const data = new FormData();
    data.append('backup_file', file);

    try {
      await client.post('/settings/restore/', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showToast('Database restored successfully! Reloading...', 'success');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      showToast(err.response?.data?.error || 'Restore failed', 'error');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Shop Settings & Backup Engine</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Configure store name, GSTIN, receipt thermal printers, and database backup</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '20px' }}>
        {/* Left: Shop Settings Form */}
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Shop Profile & Print Preferences</h3>

          <form onSubmit={handleSaveSettings} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Shop Name</label>
              <input type="text" required value={formData.shop_name} onChange={(e) => setFormData({ ...formData, shop_name: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>GSTIN Number</label>
              <input type="text" value={formData.gst_number} onChange={(e) => setFormData({ ...formData, gst_number: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Store Address</label>
              <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Phone</label>
              <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Invoice Prefix</label>
              <input type="text" value={formData.invoice_prefix} onChange={(e) => setFormData({ ...formData, invoice_prefix: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Currency Symbol</label>
              <input type="text" value={formData.currency_symbol} onChange={(e) => setFormData({ ...formData, currency_symbol: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Thermal Roll Paper Size</label>
              <select value={formData.thermal_paper_width} onChange={(e) => setFormData({ ...formData, thermal_paper_width: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}>
                <option value="80mm">80mm Thermal Paper Roll</option>
                <option value="58mm">58mm Thermal Paper Roll</option>
              </select>
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: '12px', fontWeight: '600' }}>Receipt Footer Thank-You Note</label>
              <input type="text" value={formData.receipt_footer} onChange={(e) => setFormData({ ...formData, receipt_footer: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }} />
            </div>

            <div style={{ gridColumn: 'span 2', marginTop: '10px' }}>
              <button type="submit" style={{ width: '100%', padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <Save size={18} /> Save Shop Preferences
              </button>
            </div>
          </form>
        </div>

        {/* Right: Backup & Restore */}
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Database Backup & Restore</h3>

          <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '6px' }}>Download Database Backup</h4>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Exports a complete local SQLite `.sqlite3` database file including all sales, stock, and customer data.
            </p>
            <button
              onClick={handleDownloadBackup}
              style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--accent-emerald)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Download size={16} /> Download Backup Snapshot
            </button>
          </div>

          <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: 'var(--accent-rose)' }}>Restore Database</h4>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Upload a previously downloaded `.sqlite3` backup file to restore shop operations.
            </p>
            <label style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'rgba(239, 68, 68, 0.15)', color: 'var(--accent-rose)', border: '1px solid rgba(239, 68, 68, 0.3)', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <Upload size={16} /> {restoring ? 'Restoring Data...' : 'Select Backup File & Restore'}
              <input type="file" accept=".sqlite3" onChange={handleRestoreDatabase} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
