import { checkAll, validateEmail, validateLoginPassword } from '../../common/utils/validation.js';
import { AuthLayout, AuthField } from './AuthLayout.jsx';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAdminAuth } from './AdminAuthContext.jsx';
import { useTheme } from '../../context/ThemeProvider.jsx';
import { PasswordInput } from '../../common/components/PasswordInput.jsx';

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAdminAuth();
  const { setPanel } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!checkAll(validateEmail(email), validateLoginPassword(password))) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      setPanel('admin');
      toast.success('Welcome back, Super Admin');
      navigate('/admin');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout admin kind="login" title="Super Admin Login" subtitle="Manage GymWeek platform">
      <form onSubmit={handleSubmit} className="ua-form" aria-busy={loading}>
        <AuthField label="Admin email">
          <input type="email" name="email" maxLength={254} autoComplete="email" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </AuthField>
        <AuthField label="Password">
          <PasswordInput name="password" autoComplete="current-password" maxLength={128} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </AuthField>
        <Link className="ua-forgot" to="/admin/forgot-password">Forgot password?</Link>
        <button type="submit" className="ua-submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <div className="ua-links">
        <p>Want to train? <Link to="/auth/login">Login as User</Link></p>
        <p><Link to="/auth/login">Back to user login</Link></p>
      </div>
    </AuthLayout>
  );
}
