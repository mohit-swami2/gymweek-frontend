import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from './AuthContext.jsx';
import { AuthLayout } from './AuthLayout.jsx';
import { useAuthCms } from './useAuthCms.js';
import { PasswordInput } from '../../common/components/PasswordInput.jsx';

export function LoginPage() {
  const { section, content } = useAuthCms('auth_login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout compact title={section?.title || 'Sign In'} subtitle={section?.subtitle || 'Access your GymWeek workspace'}>
      <form onSubmit={handleSubmit} className="auth-layout__form" aria-busy={loading}>
        <input type="email" name="email" autoComplete="email" aria-label={content.emailPlaceholder || 'Email'} placeholder={content.emailPlaceholder || 'Email'} value={email} onChange={(e) => setEmail(e.target.value)} required />
        <PasswordInput name="password" autoComplete="current-password" aria-label={content.passwordPlaceholder || 'Password'} placeholder={content.passwordPlaceholder || 'Password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Link className="auth-layout__forgot" to="/auth/forgot-password">{content.forgotLink || 'Forgot password?'}</Link>
        <button type="submit" className="btn-primary auth-layout__submit" disabled={loading}>
          {loading && <span className="auth-layout__spinner" aria-hidden="true" />}
          {loading ? (content.submitLoading || 'Signing in...') : (content.submitLabel || 'Sign In')}
        </button>
      </form>
      <p className="auth-layout__switch">
        New to GymWeek?{' '}
        <Link to="/auth/register">{content.registerLink || 'Create account'}</Link>
      </p>
      <div className="auth-layout__footer">
        <Link to="/admin/login">{content.adminLink || 'Login as Admin'}</Link>
      </div>
    </AuthLayout>
  );
}
