import React, { createContext, useContext, useState, useEffect } from 'react';
import client from '../api/client';

const ShopContext = createContext(null);

export const ShopProvider = ({ children }) => {
  const [shopSettings, setShopSettings] = useState({
    shop_name: "Men's Wear Retail POS",
    address: "123 Fashion Street, City",
    phone: "+91 98765 43210",
    gst_number: "22AAAAA0000A1Z5",
    currency_symbol: "₹",
    invoice_prefix: "MW-2026-",
    default_tax_rate: 5.0,
    receipt_footer: "Thank you for shopping with us! Visit again."
  });

  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(localStorage.getItem('mw_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mw_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  return (
    <ShopContext.Provider
      value={{
        shopSettings,
        setShopSettings,
        theme,
        toggleTheme,
        toasts,
        showToast
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => useContext(ShopContext);
