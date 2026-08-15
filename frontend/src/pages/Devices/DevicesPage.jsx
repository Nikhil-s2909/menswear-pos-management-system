import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Smartphone, Monitor, CheckCircle, ShieldAlert, XCircle } from 'lucide-react';

export const DevicesPage = () => {
  const { showToast } = useShop();
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    fetchDevices();
  }, []);

  const fetchDevices = async () => {
    try {
      const res = await client.get('/devices/devices/');
      setDevices(res.data.results || res.data);
    } catch (err) {
      console.error('Failed to load registered devices:', err);
    }
  };

  const handleApprove = async (id) => {
    try {
      await client.post(`/devices/devices/${id}/approve/`);
      showToast('Device approved', 'success');
      fetchDevices();
    } catch (err) {
      showToast('Failed to approve device', 'error');
    }
  };

  const handleDisable = async (id) => {
    try {
      await client.post(`/devices/devices/${id}/disable/`);
      showToast('Device disabled', 'error');
      fetchDevices();
    } catch (err) {
      showToast('Failed to disable device', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Registered Local Devices</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Manage billing PCs, phones, and tablets connected via Wi-Fi</p>
      </div>

      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Device Name</th>
              <th style={{ padding: '12px' }}>Device ID</th>
              <th style={{ padding: '12px' }}>Type</th>
              <th style={{ padding: '12px' }}>Local IP</th>
              <th style={{ padding: '12px' }}>Last Active</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{d.name}</td>
                <td style={{ padding: '14px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-muted)' }}>{d.device_id}</td>
                <td style={{ padding: '14px' }}>{d.device_type}</td>
                <td style={{ padding: '14px', fontFamily: 'var(--font-mono)' }}>{d.ip_address || '127.0.0.1'}</td>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{new Date(d.last_active).toLocaleString()}</td>
                <td style={{ padding: '14px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: 'var(--radius-full)', background: d.status === 'APPROVED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: d.status === 'APPROVED' ? 'var(--accent-emerald)' : 'var(--accent-rose)', fontSize: '12px', fontWeight: '600' }}>
                    {d.status}
                  </span>
                </td>
                <td style={{ padding: '14px', display: 'flex', gap: '8px' }}>
                  {d.status !== 'APPROVED' && (
                    <button onClick={() => handleApprove(d.id)} style={{ padding: '4px 10px', borderRadius: 'var(--radius-md)', background: 'var(--accent-emerald)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px' }}>
                      Approve
                    </button>
                  )}
                  {d.status === 'APPROVED' && (
                    <button onClick={() => handleDisable(d.id)} style={{ padding: '4px 10px', borderRadius: 'var(--radius-md)', background: 'var(--accent-rose)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px' }}>
                      Disable
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
