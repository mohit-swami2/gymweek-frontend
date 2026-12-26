import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from './AuthContext.jsx';
import { AuthLayout } from './AuthLayout.jsx';
import { useAuthCms } from './useAuthCms.js';
import { PasswordInput } from '../../common/components/PasswordInput.jsx';

export function RegisterPage() {
  const { section, content } = useAuthCms('auth_register');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout compact title={section?.title || 'Create Account'} subtitle={section?.subtitle || 'Start your GymWeek fitness journey'}>
      <form onSubmit={handleSubmit} className="auth-layout__form" aria-busy={loading}>
        <input name="name" autoComplete="name" aria-label={content.namePlaceholder || 'Full Name'} placeholder={content.namePlaceholder || 'Full Name'} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input type="email" name="email" autoComplete="email" aria-label={content.emailPlaceholder || 'Email'} placeholder={content.emailPlaceholder || 'Email'} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <PasswordInput name="password" autoComplete="new-password" aria-label={content.passwordPlaceholder || 'Password (min 6 chars)'} placeholder={content.passwordPlaceholder || 'Password (min 6 chars)'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
        <button type="submit" className="auth-layout__submit" disabled={loading}>
          {loading && <span className="auth-layout__spinner" aria-hidden="true" />}
          {loading ? (content.submitLoading || 'Creating...') : (content.submitLabel || 'Create Account')}
        </button>
      </form>
      <p className="auth-layout__switch">
        {content.loginPrompt || 'Already have an account?'}{' '}
        <Link to="/auth/login">{content.loginLink || 'Sign in'}</Link>
      </p>
      <div className="auth-layout__footer">
        <Link to="/admin/login">{content.adminLink || 'Login as Admin'}</Link>
      </div>
    </AuthLayout>
  );
}
