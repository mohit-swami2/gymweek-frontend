import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { websiteApi } from '../../common/api/client.js';
import { AuthLayout, AuthField } from './AuthLayout.jsx';
import { useAuthCms } from './useAuthCms.js';
import { PasswordInput } from '../../common/components/PasswordInput.jsx';

export function ResetPasswordPage() {
  const { section, content } = useAuthCms('auth_reset_password');
  const [password, setPassword] = useState('');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Invalid reset link');
      return;
    }
    setLoading(true);
    try {
      await websiteApi.post('/auth/reset-password', { token, password });
      toast.success('Password updated!');
      navigate('/auth/login');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout kind="recovery" title={section?.title || 'Set New Password'} subtitle={section?.subtitle || 'Choose a strong password'}>
      <form onSubmit={handleSubmit} className="ua-form" aria-busy={loading}>
        <AuthField label="New password">
          <PasswordInput name="password" autoComplete="new-password" placeholder={content.passwordPlaceholder || 'Enter your new password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </AuthField>
        <button type="submit" className="ua-submit" disabled={loading || !token}>
          {loading ? (content.submitLoading || 'Saving...') : (content.submitLabel || 'Update Password')}
        </button>
      </form>
      <div className="ua-links">
        <p><Link to="/auth/login">← {content.backLink || 'Back to login'}</Link></p>
      </div>
    </AuthLayout>
  );
}
