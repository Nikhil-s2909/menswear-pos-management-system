import React from 'react';
import { NavLink } from 'react-router-dom';
import { ShoppingCart, LayoutDashboard, Shirt, Boxes, Receipt } from 'lucide-react';

export const BottomNav = () => {
  return (
    <nav
      className="mobile-bottom-nav"
      style={{
        display: 'none',
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '64px',
        background: 'var(--bg-card)',
        borderTop: '1px solid var(--border-color)',
        zIndex: 1000,
        justifyContent: 'space-around',
        alignItems: 'center',
        padding: '0 8px'
      }}
    >
      <NavLink
        to="/pos"
        style={({ isActive }) => ({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
          fontSize: '11px',
          textDecoration: 'none'
        })}
      >
        <ShoppingCart size={20} />
        <span>POS</span>
      </NavLink>

      <NavLink
        to="/products"
        style={({ isActive }) => ({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
          fontSize: '11px',
          textDecoration: 'none'
        })}
      >
        <Shirt size={20} />
        <span>Products</span>
      </NavLink>

      <NavLink
        to="/dashboard"
        style={({ isActive }) => ({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
          fontSize: '11px',
          textDecoration: 'none'
        })}
      >
        <LayoutDashboard size={20} />
        <span>Dashboard</span>
      </NavLink>

      <NavLink
        to="/inventory"
        style={({ isActive }) => ({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
          fontSize: '11px',
          textDecoration: 'none'
        })}
      >
        <Boxes size={20} />
        <span>Stock</span>
      </NavLink>

      <NavLink
        to="/sales"
        style={({ isActive }) => ({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
          fontSize: '11px',
          textDecoration: 'none'
        })}
      >
        <Receipt size={20} />
        <span>Bills</span>
      </NavLink>
    </nav>
  );
};
