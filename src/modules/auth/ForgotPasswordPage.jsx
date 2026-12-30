import { checkAll, validateEmail } from '../../common/utils/validation.js';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { websiteApi } from '../../common/api/client.js';
import { AuthLayout, AuthField } from './AuthLayout.jsx';
import { useAuthCms } from './useAuthCms.js';

export function ForgotPasswordPage() {
  const { section, content } = useAuthCms('auth_forgot_password');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!checkAll(validateEmail(email))) return;
    setLoading(true);
    try {
      const res = await websiteApi.post('/auth/forgot-password', { email: email.trim() });
      toast.success(res.data[0]?.message || res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout kind="recovery" title={section?.title || 'Reset Password'} subtitle={section?.subtitle || "We'll send you a recovery link"}>
      <form onSubmit={handleSubmit} className="ua-form" aria-busy={loading}>
        <AuthField label="Email">
          <input type="email" name="email" maxLength={254} autoComplete="email" placeholder={content.emailPlaceholder || 'you@example.com'} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </AuthField>
        <button type="submit" className="ua-submit" disabled={loading}>
          {loading ? (content.submitLoading || 'Sending...') : (content.submitLabel || 'Send Reset Link')}
        </button>
      </form>
      <div className="ua-links">
        <p><Link to="/auth/login">← {content.backLink || 'Back to login'}</Link></p>
      </div>
    </AuthLayout>
  );
}
