import { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminApi, loadBootstrap, clearApiCache } from '../../common/api/client.js';
import { useSessionGuard, purgeLocalData, broadcastLogout } from './session.js';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [loading, setLoading] = useState(true);

  const setSession = ({ admin: adminData, expiresAt: expiry }) => {
    setAdmin(adminData);
    setExpiresAt(expiry || null);
  };

  const clearSession = () => {
    setAdmin(null);
    setExpiresAt(null);
  };

  useEffect(() => {
    loadBootstrap()
      .then((boot) => { if (boot.admin?.admin) setSession(boot.admin); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useSessionGuard('admin', Boolean(admin), expiresAt, clearSession);

  const login = async (email, password) => {
    const res = await adminApi.post('/auth/login', { email, password });
    setSession(res.data[0]);
    return res.data[0].admin;
  };

  const logout = async () => {
    try {
      await adminApi.post('/auth/logout');
    } catch {
      toast.error('Could not sign out. Check your connection and try again.');
      return;
    }
    clearApiCache();
    purgeLocalData({ drafts: true });
    broadcastLogout('admin');
    clearSession();
    window.location.href = '/admin/login';
  };

  // The admin cookie stays in place; the API adds a separate, short-lived user cookie.
  const impersonateUser = async (userId) => {
    const res = await adminApi.post(`/users/${userId}/impersonate`);
    purgeLocalData({ drafts: true });
    window.location.href = '/dashboard';
    return res.data[0].user;
  };

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout, impersonateUser }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
};
