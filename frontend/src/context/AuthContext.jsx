import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [store, setStore] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshCartCount = useCallback(async (roleOverride) => {
    const activeRole = roleOverride ?? user?.role;
    if (activeRole !== 'buyer') {
      setCartCount(0);
      return;
    }
    try {
      const { data } = await api.get('/cart');
      setCartCount(Number(data.total_items || 0));
    } catch {
      setCartCount(0);
    }
  }, [user?.role]);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('ternakfeed_token');
    if (!token) {
      setUser(null);
      setStore(null);
      setCartCount(0);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setStore(data.store || null);
      if (data.user?.role === 'buyer') {
        const cartRes = await api.get('/cart');
        setCartCount(Number(cartRes.data.total_items || 0));
      } else {
        setCartCount(0);
      }
    } catch {
      localStorage.removeItem('ternakfeed_token');
      setUser(null);
      setStore(null);
      setCartCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('ternakfeed_token', data.token);
    setUser(data.user);
    setStore(data.store || null);
    if (data.user.role === 'buyer') {
      await refreshCartCount('buyer');
    } else {
      setCartCount(0);
    }
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('ternakfeed_token', data.token);
    setUser(data.user);
    setStore(data.store || null);
    setCartCount(0);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('ternakfeed_token');
    setUser(null);
    setStore(null);
    setCartCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        store,
        setStore,
        cartCount,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        refreshCartCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
