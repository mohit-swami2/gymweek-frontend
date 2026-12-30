import { safeUrl } from '../../common/utils/sanitize.js';
import { checkAll, validateTime, validateTimezone, validateBoolean, validateOption } from '../../common/utils/validation.js';
import { SkeletonRows } from '../../common/components/Skeleton.jsx';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Send, RefreshCw } from 'lucide-react';
import { tgApi } from './telegramApi.js';
import { useAuth } from '../auth/AuthContext.jsx';
import './telegram.css';

const WATER_FREQUENCIES = [['low', '1 a day'], ['normal', '2 a day'], ['high', '4 a day'], ['max', '6 a day']];

function ago(at) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 48 * 60) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
}

export function TelegramSettings() {
  const { authMeta } = useAuth();
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [checks, setChecks] = useState([]);

  const load = useCallback(async () => {
    try {
      const [s] = await tgApi('/status');
      setStatus(s);
      setForm(s.settings);
      if (s.connected) setLink('');
    } catch (err) {
      setStatus((prev) => prev || { error: err.message });
    }
  }, []);

  useEffect(() => {
    load();
    tgApi('/checkins').then(setChecks).catch(() => {});
  }, [load]);

  useEffect(() => {
    if (!link || status?.connected) return undefined;
    const id = setInterval(load, 3000);
    const stop = setTimeout(() => clearInterval(id), 15 * 60 * 1000);
    return () => { clearInterval(id); clearTimeout(stop); };
  }, [link, status?.connected, load]);

  const connect = async () => {
    // Open a blank tab during the click so browsers don't block the popup.
    const tab = window.open('about:blank', '_blank');
    setBusy(true);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const [data] = await tgApi('/link', { method: 'POST', body: { timezone } });
      const url = safeUrl(data.url);
      if (!url) throw new Error('Received an invalid Telegram link');
      setLink(url);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      }
    } catch (err) {
      tab?.close();
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const run = async (fn, message) => {
    setBusy(true);
    try {
      await fn();
      if (message) toast.success(message);
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  const save = () => {
    if (!checkAll(
      validateTime(form.reminderTime, 'Daily plan time'),
      validateTime(form.followUpTime, 'Evening reminder time'),
      validateTimezone(form.timezone),
      validateOption(form.waterFrequency, WATER_FREQUENCIES.map(([id]) => id), 'Water reminder frequency', { required: false }),
      Object.entries(form)
        .filter(([key]) => key === 'enabled' || key.endsWith('Enabled'))
        .map(([, value]) => validateBoolean(value, 'Each reminder setting')),
    )) return;
    run(async () => {
      const [s] = await tgApi('/settings', { method: 'PATCH', body: form });
      setStatus(s);
      setForm(s.settings);
    }, 'Telegram settings saved');
  };

  const togglePause = () => {
    const pauseToday = !status.pausedToday;
    // Only the pause changes, so unsaved edits in the form are kept.
    run(async () => {
      const [s] = await tgApi('/settings', { method: 'PATCH', body: { pauseToday } });
      setStatus(s);
    }, pauseToday ? 'Reminders paused for today' : 'Reminders resumed');
  };

  const disconnect = () => {
    if (!window.confirm('Disconnect Telegram from GymWeek? Your saved workouts will remain.')) return;
    run(async () => {
      await tgApi('/connection', { method: 'DELETE' });
      await load();
    }, 'Telegram disconnected');
  };

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

  return (
    <section className="card tg-settings">
      <div className="tg-settings__head">
        <div className="tg-settings__icon"><Send size={20} /></div>
        <div>
          <h2>Telegram Coach</h2>
          <p>Get workouts, greetings, and wellness reminders throughout the day in Telegram.</p>
        </div>
        {status?.connected && <span className="tg-connected">Connected</span>}
      </div>

      {!status && <div role="status" aria-label="Loading Telegram settings" aria-busy="true" style={{ width: '100%' }}><SkeletonRows count={3} /></div>}
      {status?.error && <p className="tg-error">{status.error} <button type="button" className="tg-secondary" onClick={load}><RefreshCw size={14} /> Retry</button></p>}

      {status && !status.error && !status.configured && (
        <p className="tg-muted">Telegram notifications are not configured on this server yet.</p>
      )}

      {status?.configured && !status.connected && (
        <>
          <ol className="tg-steps">
            <li>Click Connect Telegram.</li>
            <li>Tap Start in Telegram, then confirm your account.</li>
            <li>Receive workouts, water reminders, and healthy habit tips throughout the day.</li>
          </ol>
          <button type="button" className="tg-primary" onClick={connect} disabled={busy || authMeta?.isImpersonating}>
            <Send size={16} /> Connect Telegram
          </button>
          {authMeta?.isImpersonating && <p className="tg-muted">The user must connect Telegram from their own account.</p>}
          {safeUrl(link) && <p className="tg-muted">Waiting for confirmation… <a href={safeUrl(link)} target="_blank" rel="noreferrer">Open Telegram again</a>. This link expires in 15 minutes.</p>}
        </>
      )}

      {status?.connected && form && (
        <div className="tg-stack">
          <p className="tg-muted">
            Connected as <strong>{status.username ? `@${status.username}` : status.firstName || 'Telegram user'}</strong>
            {status.botUsername ? <> · Bot: <a href={safeUrl(`https://t.me/${encodeURIComponent(status.botUsername)}`)} target="_blank" rel="noreferrer">@{status.botUsername}</a></> : null}
          </p>
          {status.blocked && <p className="tg-error">The bot can't message you. Unblock it in Telegram and send /start.</p>}
          {status.delivery && (status.delivery.healthy ? (
            <p className="tg-muted tg-delivery">
              Reminders last checked {ago(status.delivery.lastRunAt)} · Last reminder sent: {status.delivery.lastDeliveredAt ? ago(status.delivery.lastDeliveredAt) : 'none yet'}
            </p>
          ) : (
            <p className="tg-error" role="status">
              Scheduled reminders aren’t running right now{status.delivery.lastRunAt ? ` (last checked ${ago(status.delivery.lastRunAt)})` : ''}. The bot still replies to messages.
            </p>
          ))}
          <label className="tg-check"><input type="checkbox" checked={form.enabled} onChange={(e) => set('enabled', e.target.checked)} /> Enable Telegram notifications</label>
          {status.settings?.enabled && (
            <div className="tg-row">
              <button type="button" className="tg-secondary" disabled={busy} onClick={togglePause}>{status.pausedToday ? 'Resume reminders now' : 'Pause reminders for today'}</button>
              {status.pausedToday && <span className="tg-muted">Paused. Reminders start again tomorrow.</span>}
            </div>
          )}
          <div className="tg-grid">
            <label>Daily plan time
              <input type="time" required value={form.reminderTime} onChange={(e) => set('reminderTime', e.target.value)} />
            </label>
            <label>Evening reminder time
              <input type="time" required value={form.followUpTime} onChange={(e) => set('followUpTime', e.target.value)} />
            </label>
          </div>
          <label className="tg-label">Timezone
            <select required value={form.timezone} onChange={(e) => set('timezone', e.target.value)}>
              {[...new Set([form.timezone, 'UTC', ...zones])].map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </label>
          <label className="tg-check"><input type="checkbox" checked={form.followUpEnabled} onChange={(e) => set('followUpEnabled', e.target.checked)} /> Remind me if my workout is unfinished</label>
          <label className="tg-check"><input type="checkbox" checked={form.weeklyEnabled} onChange={(e) => set('weeklyEnabled', e.target.checked)} /> Send weekly report on Sunday at 20:30</label>
          <label className="tg-check"><input type="checkbox" checked={form.restDaysEnabled} onChange={(e) => set('restDaysEnabled', e.target.checked)} /> Send messages on rest days</label>
          <label className="tg-check"><input type="checkbox" checked={form.planNudgeEnabled !== false} onChange={(e) => set('planNudgeEnabled', e.target.checked)} /> Remind me to plan my week when I have no plan</label>
          <fieldset className="tg-wellness-options">
            <legend>All-day wellness reminders</legend>
            <label className="tg-check"><input type="checkbox" checked={form.wellnessEnabled !== false} onChange={(e) => set('wellnessEnabled', e.target.checked)} /> Send wellness reminders throughout the day</label>
            <p className="tg-muted">From 07:00 to 22:00 in your timezone. Send /schedule to the bot to see every reminder.</p>
            <div className="tg-grid">
              {[
                ['greetingsEnabled', 'Morning and good night greetings'],
                ['hydrationEnabled', 'Drinking water and energy'],
                ['mealsEnabled', 'Breakfast, lunch, and dinner'],
                ['movementEnabled', 'Walking, warm-up, and stretching'],
              ].map(([key, label]) => (
                <label key={key} className="tg-check">
                  <input type="checkbox" checked={form[key] !== false} disabled={form.wellnessEnabled === false} onChange={(e) => set(key, e.target.checked)} />
                  {label}
                </label>
              ))}
            </div>
            <label className="tg-label">Water reminders
              <select value={form.waterFrequency || 'normal'} disabled={form.wellnessEnabled === false || form.hydrationEnabled === false} onChange={(e) => set('waterFrequency', e.target.value)}>
                {WATER_FREQUENCIES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <p className="tg-muted">Water reminders stop once you reach your daily goal. Set that goal in Daily wellness on your dashboard.</p>
          </fieldset>
          <div className="tg-row">
            <button type="button" className="tg-primary" disabled={busy} onClick={save}>Save Telegram settings</button>
            <button type="button" className="tg-secondary" disabled={busy} onClick={() => run(() => tgApi('/send-today', { method: 'POST', body: {} }), 'Today’s plan sent to Telegram')}>Send today’s plan now</button>
            <button type="button" className="tg-secondary" disabled={busy} onClick={disconnect}>Disconnect</button>
          </div>
        </div>
      )}

      {checks.length > 0 && (
        <details className="tg-details">
          <summary>Recent daily check-ins</summary>
          <ul className="tg-plan">
            {checks.map((c) => (
              <li key={c._id}>
                <strong>{new Date(c.checkInDate).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' })}</strong>
                <span>🔥 {c.streakDay}{c.note ? ` · ${c.note}` : ''}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
