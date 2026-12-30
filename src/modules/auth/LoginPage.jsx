import { checkAll, validateEmail, validateLoginPassword } from '../../common/utils/validation.js';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from './AuthContext.jsx';
import { AuthLayout, AuthField } from './AuthLayout.jsx';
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
    if (!checkAll(validateEmail(email), validateLoginPassword(password))) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout kind="login" title={section?.title || 'Sign In'} subtitle={section?.subtitle || 'Access your GymWeek workspace'}>
      <form onSubmit={handleSubmit} className="ua-form" aria-busy={loading}>
        <AuthField label="Email">
          <input type="email" name="email" maxLength={254} autoComplete="email" aria-label={content.emailPlaceholder || 'Email'} placeholder={content.emailPlaceholder || 'you@example.com'} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </AuthField>
        <AuthField label="Password">
          <PasswordInput name="password" autoComplete="current-password" maxLength={128} aria-label={content.passwordPlaceholder || 'Password'} placeholder={content.passwordPlaceholder || 'Enter your password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </AuthField>
        <Link className="ua-forgot" to="/auth/forgot-password">{content.forgotLink || 'Forgot password?'}</Link>
        <button type="submit" className="ua-submit" disabled={loading}>
          {loading && <span className="ua-spinner" aria-hidden="true" />}
          {loading ? (content.submitLoading || 'Signing in...') : (content.submitLabel || 'Sign In')}
        </button>
      </form>
      <div className="ua-links">
        <p>New to GymWeek? <Link to="/auth/register">{content.registerLink || 'Create account'}</Link></p>
      </div>
    </AuthLayout>
  );
}
