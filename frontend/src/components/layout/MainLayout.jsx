import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from '../common/Header';
import { Sidebar } from '../common/Sidebar';
import { BottomNav } from '../common/BottomNav';
import { ToastContainer } from '../common/Toast';

export const MainLayout = () => {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      <Header />
      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        <Sidebar />
        <main
          style={{
            flex: 1,
            padding: '24px',
            maxWidth: '1600px',
            margin: '0 auto',
            width: '100%',
            overflowX: 'hidden'
          }}
        >
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <ToastContainer />
    </div>
  );
};
