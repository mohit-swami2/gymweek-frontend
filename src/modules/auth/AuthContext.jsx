import { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { websiteApi, loadBootstrap, clearApiCache } from '../../common/api/client.js';
import { useSessionGuard, purgeLocalData, broadcastLogout } from './session.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authMeta, setAuthMeta] = useState({});
  const [expiresAt, setExpiresAt] = useState(null);
  const [loading, setLoading] = useState(true);

  const setSession = ({ user: userData, expiresAt: expiry, authMeta: meta }) => {
    setUser(userData);
    setAuthMeta(meta || {});
    setExpiresAt(expiry || null);
  };

  const clearSession = () => {
    setUser(null);
    setAuthMeta({});
    setExpiresAt(null);
  };

  useEffect(() => {
    loadBootstrap()
      .then((boot) => { if (boot.user?.user) setSession(boot.user); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useSessionGuard('user', Boolean(user), expiresAt, clearSession);

  const login = async (email, password) => {
    const res = await websiteApi.post('/auth/login', { email, password });
    setSession(res.data[0]);
    return res.data[0].user;
  };

  const register = async (name, email, password) => {
    const res = await websiteApi.post('/auth/register', { name, email, password });
    setSession(res.data[0]);
    return res.data[0].user;
  };

  const logout = async () => {
    try {
      await websiteApi.post('/auth/logout');
    } catch (err) {
      toast.error('Could not sign out. Check your connection and try again.');
      throw err;
    }
    clearApiCache();
    purgeLocalData({ drafts: true });
    broadcastLogout('user');
    clearSession();
  };

  const updateUser = (userData) => {
    setUser((prev) => (prev ? { ...prev, ...userData } : prev));
  };

  const exitImpersonation = async () => {
    try {
      await logout();
      window.location.href = '/admin/users';
    } catch { /* Error already shown. */ }
  };

  return (
    <AuthContext.Provider value={{
      user, authMeta, loading, login, register, updateUser, exitImpersonation,
      logout: () => logout().catch(() => {}),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
