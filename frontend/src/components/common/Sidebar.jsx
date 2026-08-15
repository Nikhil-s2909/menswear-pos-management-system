import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Shirt,
  Boxes,
  Truck,
  Users,
  Receipt,
  DollarSign,
  BarChart3,
  Smartphone,
  Settings,
  ShieldAlert
} from 'lucide-react';

export const Sidebar = () => {
  const { user } = useAuth();
  const role = user?.role || 'CASHIER';

  const isAllowed = (allowedRoles) => {
    if (user?.is_superuser) return true;
    return allowedRoles.includes(role);
  };

  const navItems = [
    { label: 'POS Billing', path: '/pos', icon: ShoppingCart, roles: ['ADMIN', 'MANAGER', 'CASHIER', 'SALES_STAFF'], highlight: true },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Products & Variants', path: '/products', icon: Shirt, roles: ['ADMIN', 'MANAGER', 'SALES_STAFF'] },
    { label: 'Inventory Stock', path: '/inventory', icon: Boxes, roles: ['ADMIN', 'MANAGER', 'SALES_STAFF'] },
    { label: 'Purchases', path: '/purchases', icon: Truck, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Suppliers', path: '/suppliers', icon: Users, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Sales History', path: '/sales', icon: Receipt, roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
    { label: 'Customers', path: '/customers', icon: Users, roles: ['ADMIN', 'MANAGER', 'CASHIER', 'SALES_STAFF'] },
    { label: 'Expenses', path: '/expenses', icon: DollarSign, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Reports & Analytics', path: '/reports', icon: BarChart3, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Device Management', path: '/devices', icon: Smartphone, roles: ['ADMIN'] },
    { label: 'Settings & Backup', path: '/settings', icon: Settings, roles: ['ADMIN'] },
  ];

  return (
    <aside
      className="desktop-sidebar"
      style={{
        width: '240px',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 64px)',
        position: 'sticky',
        top: '64px',
        overflowY: 'auto'
      }}
    >
      <div style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {navItems.filter(item => isAllowed(item.roles)).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                background: isActive
                  ? 'var(--accent-primary)'
                  : item.highlight
                  ? 'rgba(37, 99, 235, 0.12)'
                  : 'transparent',
                fontWeight: isActive ? '600' : '500',
                fontSize: '14px',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                border: item.highlight && !isActive ? '1px solid rgba(37, 99, 235, 0.3)' : 'none'
              })}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </aside>
  );
};
