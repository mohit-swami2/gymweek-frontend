import { checkAll, validateEmail } from '../../common/utils/validation.js';
import { AuthLayout, AuthField } from './AuthLayout.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi } from '../../common/api/client.js';

export function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!checkAll(validateEmail(email))) return;
    setLoading(true);
    try {
      const res = await adminApi.post('/auth/forgot-password', { email: email.trim() });
      toast.success(res.data[0]?.message || res.message || 'Reset link sent');
      setSent(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout admin kind="recovery" title="Admin Reset Password" subtitle={sent ? 'Check your inbox for a recovery link.' : "We'll send a recovery link to your admin email"}>
      <form onSubmit={handleSubmit} className="ua-form" aria-busy={loading}>
        <AuthField label="Admin email">
          <input type="email" name="email" maxLength={254} autoComplete="email" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </AuthField>
        <button type="submit" className="ua-submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
      <div className="ua-links">
        <p><Link to="/admin/login">← Back to login</Link></p>
      </div>
    </AuthLayout>
  );
}
