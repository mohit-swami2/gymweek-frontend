import { LIMITS, checkAll, validateContactForm } from '../../common/utils/validation.js';
import { useState } from 'react';
import { Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { websiteApi } from '../../common/api/client.js';

function Field({ label, name, type = 'text', value, onChange, multiline, placeholder, required = false, autoComplete, minLength, maxLength }) {
  return (
    <label className="uw-field">
      <span>{label}</span>
      {multiline ? (
        <textarea name={name} rows={4} value={value} onChange={(e) => onChange(e.target.value)}
          minLength={minLength} maxLength={maxLength} placeholder={placeholder} required={required} />
      ) : (
        <input name={name} type={type} value={value} onChange={(e) => onChange(e.target.value)}
          minLength={minLength} maxLength={maxLength} placeholder={placeholder} required={required} autoComplete={autoComplete} />
      )}
    </label>
  );
}

export function Contact({ section }) {
  const content = section?.content || {};
  const fields = content.fields || {};
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const update = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  // The approved design removes the old terminal decoration; retain custom CMS labels.
  const customTerminal = content.terminalLabel && content.terminalLabel !== '/ MESSAGE TERMINAL';
  const customLive = content.liveLabel && content.liveLabel !== '● LIVE';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!checkAll(validateContactForm(form))) return;
    setSubmitting(true);
    try {
      await websiteApi.post('/contacts', { ...form, name: form.name.trim(), email: form.email.trim() });
      toast.success(content.successToast || "Message sent! We'll get back to you soon.");
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="uw-section">
      <div className="uw-card uw-split uw-contact">
        <div className="uw-split__copy">
          <div className="uw-kicker">Let’s talk</div>
          <h2>
            {section?.title || <>Got a<br />question?<br /><span className="uw-lime">Say hello.</span></>}
          </h2>
          <p>{section?.subtitle || 'Questions? Feedback? We respond in under 24 hours.'}</p>
          <p className="uw-contact__note">
            <ShieldCheck size={15} />
            <span>{content.note || 'SSL encrypted · GDPR compliant'}</span>
          </p>
        </div>
        <form className="uw-contact__form" onSubmit={handleSubmit} aria-busy={submitting}>
          {(customTerminal || customLive) && (
            <div className="uw-between uw-contact__meta">
              <span>{customTerminal ? content.terminalLabel : ''}</span>
              <span>{customLive ? content.liveLabel : ''}</span>
            </div>
          )}
          <div className="uw-contact__pair">
            <Field label={fields.name || 'Name'} name="name" placeholder="Your name" autoComplete="name"
              value={form.name} onChange={update('name')} required minLength={2} maxLength={LIMITS.contactNameMax} />
            <Field label={fields.email || 'Email'} name="email" type="email" placeholder="you@example.com"
              autoComplete="email" value={form.email} onChange={update('email')} required maxLength={LIMITS.email} />
          </div>
          <Field label={fields.subject || 'Subject'} name="subject" placeholder="How can we help?"
            value={form.subject} onChange={update('subject')} maxLength={LIMITS.subject} />
          <Field label={fields.message || 'Your Message'} name="message" placeholder="Tell us what’s on your mind…"
            multiline value={form.message} onChange={update('message')} required minLength={LIMITS.messageMin} maxLength={LIMITS.messageMax} />
          <div className="uw-between uw-contact__foot">
            <small>{form.message.length} / {LIMITS.messageMax}</small>
            <button type="submit" className="uw-btn uw-btn--primary" disabled={submitting}>
              <Send size={16} />
              {submitting ? 'Sending...' : (content.ctaLabel || 'Send Message')}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
