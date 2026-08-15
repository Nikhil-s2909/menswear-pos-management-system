import React, { createContext, useContext, useState, useEffect } from 'react';
import client from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('mw_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await client.get('/accounts/me/');
      setUser(res.data);
    } catch (err) {
      console.error('Auth verification failed:', err);
      localStorage.removeItem('mw_access_token');
      localStorage.removeItem('mw_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    const res = await client.post('/accounts/token/', { username, password });
    localStorage.setItem('mw_access_token', res.data.access);
    localStorage.setItem('mw_refresh_token', res.data.refresh);
    
    // Fetch User Profile
    const profileRes = await client.get('/accounts/me/');
    setUser(profileRes.data);
    return profileRes.data;
  };

  const logout = () => {
    localStorage.removeItem('mw_access_token');
    localStorage.removeItem('mw_refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
