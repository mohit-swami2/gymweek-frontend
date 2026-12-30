import { checkAll, validateCheckInNote } from '../../common/utils/validation.js';
import { SkeletonRows } from '../../common/components/Skeleton.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Flame, Dumbbell, LayoutDashboard } from 'lucide-react';
import { PageHero } from '../../common/components/PageHero.jsx';
import { notifyStreakUpdated } from '../user-dashboard/streakEvents.js';
import { tgApi } from './telegramApi.js';
import { DetailedWorkout } from './DetailedWorkout.jsx';
import { WellnessCard } from './WellnessCard.jsx';
import './telegram.css';

function loadTelegramScript() {
  if (window.Telegram?.WebApp) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-telegram-sdk]');
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-web-app.js';
    script.async = true;
    script.dataset.telegramSdk = 'true';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load Telegram. Check your connection and reopen this page.'));
    document.head.appendChild(script);
  });
}

export function TelegramMiniApp() {
  const [day, setDay] = useState(null);
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async (date) => {
    const [data] = await tgApi(`/day${date ? `?date=${encodeURIComponent(date)}` : ''}`, { mini: true });
    setDay(data);
    setNote(data.checkIn?.note || '');
    return data;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadTelegramScript();
        const app = window.Telegram?.WebApp;
        if (!app?.initData) throw new Error('Open this page using the Open Workout App button in GymWeek Coach on Telegram.');
        app.ready();
        app.expand();
        app.setHeaderColor?.('#080808');
        app.setBackgroundColor?.('#080808');
        const params = new URLSearchParams(window.location.search);
        const rawDate = params.get('date');
        const rawId = params.get('session');
        const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate || '') ? rawDate : null;
        const id = /^[a-f\d]{24}$/i.test(rawId || '') ? rawId : null;
        const [data, [s] = []] = await Promise.all([
          load(date),
          id ? tgApi(`/sessions/${id}`, { mini: true }) : undefined,
        ]);
        if (s && !cancelled) setSession(s);
        if (!cancelled && !data) setError('Could not load your workout.');
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [load]);

  const openWorkout = async (mode) => {
    setBusy(true);
    try {
      if (day.session) {
        const [s] = await tgApi(`/sessions/${day.session._id}`, { mini: true });
        setSession(s);
      } else {
        const [s] = await tgApi('/day/open', { method: 'POST', mini: true, body: { date: day.date, mode } });
        setSession(s);
      }
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  const checkIn = async () => {
    if (!checkAll(validateCheckInNote(note))) return;
    setBusy(true);
    try {
      await tgApi('/checkin', { method: 'POST', mini: true, body: { note } });
      notifyStreakUpdated();
      await load(day.date);
      toast.success('Check-in saved');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="tg-page">
      <main className="tg-container">
        <header className="tg-navbar">
          <div className="tg-brand"><span className="tg-brand__icon"><Dumbbell size={19} /></span>GYM<span className="tg-brand__accent">WEEK</span> <small>COACH</small></div>
        </header>
        {error && (
          <div className="tg-error" role="alert">
            <span>{error}</span>
            <a href="/dashboard" className="tg-error__link">Go to GymWeek dashboard</a>
          </div>
        )}
        {!day && !error && <div className="tg-card"><div role="status" aria-label="Loading your workout" aria-busy="true" style={{ width: '100%' }}><SkeletonRows count={4} /></div></div>}
        {session ? (
          <DetailedWorkout key={session._id} initialSession={session} mini onBack={() => {
            setSession(null);
            load(day?.date).catch((err) => setError(err.message));
          }} />
        ) : day && (
          <div className="tg-stack">
            <PageHero
              className="training-hero"
              eyebrow={day.date}
              title={`Hi, ${day.user.name}`}
              description={`${day.user.currentStreak} day streak · Let’s make today count.`}
              actions={day.date === day.today && !day.checkIn ? (
                <button type="button" className="tg-primary training-hero__primary" disabled={busy} onClick={checkIn}>
                  <Flame size={16} /> Mark streak
                </button>
              ) : null}
            />

            <div className="tg-layout">
            <div className="tg-stack">
            <section className="tg-card">
              <h2>{day.hasPlan === false && !day.session ? 'No plan this week' : day.day?.isRestDay ? 'Rest & recovery' : day.day?.focus || 'Today’s workout'}</h2>
              {day.session ? (
                <>
                  <p className="tg-muted">
                    {day.session.status === 'completed' ? 'Completed and saved to GymWeek.'
                      : day.session.status === 'skipped' ? 'This workout was skipped.'
                        : 'Your workout is saved as a draft.'}
                  </p>
                  <ul className="tg-plan">
                    {day.session.exerciseLogs.map((e, i) => (
                      <li key={i}><strong>{e.exerciseId?.name || 'Exercise'}</strong>
                        <span>{e.setLogs.filter((s) => s.completed).length}/{e.setLogs.length} sets</span></li>
                    ))}
                  </ul>
                  <button type="button" className="tg-primary" disabled={busy} onClick={() => openWorkout('bulk')}>
                    {day.session.status === 'completed' ? 'View workout report' : 'Open workout'}
                  </button>
                </>
              ) : day.day && !day.day.isRestDay && day.day.exercises.length ? (
                <>
                  <ul className="tg-plan">
                    {day.day.exercises.map((e, i) => (
                      <li key={i}><strong>{e.name}</strong>
                        <span>{e.sets.map((s) => `${s.targetWeight ?? 0} kg × ${s.targetReps ?? 0}`).join(', ')}</span></li>
                    ))}
                  </ul>
                  {day.date <= day.today && (
                    <div className="tg-row">
                      {day.date === day.today && <button type="button" className="tg-primary tg-grow" disabled={busy} onClick={() => openWorkout('live')}>Start live</button>}
                      <button type="button" className="tg-secondary tg-grow" disabled={busy} onClick={() => openWorkout('bulk')}>Log after gym</button>
                    </div>
                  )}
                </>
              ) : <p className="tg-muted">{day.hasPlan === false ? 'Send /plan to the bot to set up your week, or /quick for a short workout.' : day.day?.isRestDay ? 'Take time to recover today.' : 'No workout is planned for this day.'}</p>}
            </section>

            {day.date === day.today && <WellnessCard mini />}

            </div>
            <div className="tg-stack tg-layout__aside">
            {day.date === day.today && (
              <section className="tg-card tg-checkin">
                <h2>{day.checkIn ? '✓ Checked in today' : 'Daily check-in'}</h2>
                <label className="tg-label">Check-in note (optional)
                  <textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="How are you feeling today?" />
                </label>
                <button type="button" className="tg-primary" disabled={busy} onClick={checkIn}>
                  <Flame size={16} /> {day.checkIn ? 'Save check-in note' : 'Mark streak'}
                </button>
              </section>
            )}
            </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export function WebsiteDetailedWorkout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    tgApi(`/sessions/${encodeURIComponent(id)}`)
      .then(([s]) => { if (!cancelled) setSession(s); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div className="tg-page">
      <main className="tg-container">
        <header className="tg-navbar">
          <div className="tg-brand"><span className="tg-brand__icon"><Dumbbell size={19} /></span>GYM<span className="tg-brand__accent">WEEK</span> <small>DETAILED LOG</small></div>
          {!session && <button type="button" className="tg-secondary" onClick={() => navigate('/dashboard')}><LayoutDashboard size={15} /> Go to dashboard</button>}
        </header>
        {error && (
          <div className="tg-error">
            {error}
            <button type="button" className="tg-secondary" onClick={() => navigate('/history')}>Back to history</button>
          </div>
        )}
        {!session && !error && <div className="tg-card"><div role="status" aria-label="Loading workout" aria-busy="true" style={{ width: '100%' }}><SkeletonRows count={4} /></div></div>}
        {session && <DetailedWorkout key={session._id} initialSession={session} onBack={() => navigate('/history')} />}
      </main>
    </div>
  );
}
