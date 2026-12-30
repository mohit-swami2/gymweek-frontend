import { checkAll, validateNewPassword, NEW_PASSWORD_PLACEHOLDER } from '../../common/utils/validation.js';
import { AuthLayout, AuthField } from './AuthLayout.jsx';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useResetToken, clearResetToken } from './useResetToken.js';
import { toast } from 'sonner';
import { adminApi } from '../../common/api/client.js';
import { PasswordInput } from '../../common/components/PasswordInput.jsx';

export function AdminResetPasswordPage() {
  const [password, setPassword] = useState('');
  const token = useResetToken();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Invalid reset link');
      return;
    }
    if (!checkAll(validateNewPassword(password))) return;
    setLoading(true);
    try {
      await adminApi.post('/auth/reset-password', { token, password });
      clearResetToken();
      toast.success('Password updated!');
      navigate('/admin/login');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout admin kind="recovery" title="Admin New Password" subtitle="Choose a strong password">
      <form onSubmit={handleSubmit} className="ua-form" aria-busy={loading}>
        <AuthField label="New password">
          <PasswordInput name="password" autoComplete="new-password" placeholder={NEW_PASSWORD_PLACEHOLDER} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={72} />
        </AuthField>
        <button type="submit" className="ua-submit" disabled={loading || !token}>
          {loading ? 'Saving...' : 'Update Password'}
        </button>
      </form>
      <div className="ua-links">
        <p><Link to="/admin/login">← Back to login</Link></p>
      </div>
    </AuthLayout>
  );
}
