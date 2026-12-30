import { checkAll, validateNumber, validateOption } from '../../common/utils/validation.js';
import { SkeletonBlock } from '../../common/components/Skeleton.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Droplets, RefreshCw } from 'lucide-react';
import { tgApi } from './telegramApi.js';
import './telegram.css';

const HABITS = [
  ['breakfast', 'Breakfast'],
  ['move', 'Walk'],
  ['lunch', 'Lunch'],
  ['dinner', 'Dinner'],
  ['stretch', 'Stretching'],
];

export function WellnessCard({ mini = false }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState('');
  const [editingSteps, setEditingSteps] = useState(false);
  const busyRef = useRef(false);
  const request = useRef(0);

  const load = useCallback(async (fresh = false) => {
    const id = ++request.current;
    try {
      const [result] = await tgApi('/wellness', { mini, fresh: fresh === true });
      if (id !== request.current) return;
      setData(result);
      setError('');
    } catch (err) {
      if (id === request.current) setError(err.message);
    }
  }, [mini]);

  useEffect(() => {
    load();
    const refresh = () => {
      if (document.visibilityState === 'visible' && !busyRef.current) load();
    };
    const timer = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  const act = async (action, value) => {
    if (busyRef.current) return;
    if (!checkAll(
      action === 'steps' ? validateNumber(value, 'Steps', { min: 0, max: 100000, required: true, integer: true }) : '',
      action === 'e' ? validateOption(value, ['low', 'okay', 'great'], 'Energy') : '',
      action === 'h' ? validateOption(value, HABITS.map(([id]) => id), 'Habit') : '',
    )) return;
    busyRef.current = true;
    setBusy(true);
    ++request.current;
    try {
      const [updated] = await tgApi('/wellness', { method: 'POST', mini, body: { action, value: action === 'steps' ? String(Number(value)) : value } });
      if (action === 'steps') setEditingSteps(false);
      if (updated && data?.days?.some((d) => d.date === updated.date)) {
        setData((prev) => ({ ...prev, days: prev.days.map((d) => (d.date === updated.date ? { ...d, ...updated } : d)) }));
      } else {
        await load(true);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const today = data?.days?.[0];
  return (
    <section className={`${mini ? 'tg-card' : 'card tg-settings'} tg-wellness`} aria-label="Daily wellness">
      <div className="tg-wellness__head">
        <div>
          <h2>Daily wellness</h2>
          <p className="tg-muted">Water, movement, and healthy habits from Telegram and GymWeek.</p>
        </div>
        <button type="button" className="tg-secondary" onClick={() => load(true)} disabled={busy} aria-label="Refresh wellness">
          <RefreshCw size={15} />
        </button>
      </div>

      {error && <p className="tg-error" role="alert">{error}</p>}
      {!data && !error && <div role="status" aria-label="Loading wellness" aria-busy="true" style={{ width: '100%' }}><div className="gw-sk-grid"><SkeletonBlock height={120} radius={16} /><SkeletonBlock height={120} radius={16} /></div></div>}
      {today && (
        <div className="tg-stack">
          <div className="tg-wellness__layout">
            <div className="tg-wellness__water">
              <div className="tg-water-stat">
                <div><span>Water today</span><strong>{today.waterMl.toLocaleString()} <small>ml</small></strong></div>
                <div className="tg-water-bottle" aria-hidden="true">
                  <div className="tg-water-bottle__body">
                    <span style={{ height: `${Math.min(100, today.waterMl / 20)}%` }} />
                  </div>
                </div>
              </div>
              <div>
                <div className="tg-progress" role="progressbar" aria-label="Water intake" aria-valuemin={0} aria-valuemax={2000} aria-valuenow={Math.min(today.waterMl, 2000)}>
                  <span style={{ width: `${Math.min(100, today.waterMl / 20)}%` }} />
                </div>
                <p className="tg-muted tg-wellness__hint">Suggested goal: 2,000 ml. Adjust to your thirst and personal needs.</p>
              </div>
          <div className="tg-row">
            <button type="button" className="tg-primary" disabled={busy} onClick={() => act('w', 250)}><Droplets size={15} /> +250 ml</button>
            <button type="button" className="tg-primary" disabled={busy} onClick={() => act('w', 500)}><Droplets size={15} /> +500 ml</button>
            <button type="button" className="tg-secondary" disabled={busy || !today.waterMl} onClick={() => act('u')}>Undo water</button>
          </div>

            </div>
            <div className="tg-wellness__side">
              <div className="tg-wellness__stats">
                <div className="tg-wellness__steps"><strong>{today.steps.toLocaleString()}</strong><span>Steps today</span>
            {editingSteps ? (
              <form className="tg-row" onSubmit={(e) => {
                e.preventDefault();
                act('steps', steps);
              }}>
                <label className="tg-label">Total steps today
                  <input type="number" min="0" max="100000" step="1" required value={steps} onChange={(e) => setSteps(e.target.value)} />
                </label>
                <button type="submit" className="tg-primary" disabled={busy}>Save steps</button>
                <button type="button" className="tg-secondary" disabled={busy} onClick={() => setEditingSteps(false)}>Cancel</button>
              </form>
            ) : (
              <div><button type="button" className="tg-secondary" disabled={busy} onClick={() => {
                setSteps(String(today.steps || ''));
                setEditingSteps(true);
              }}>Log steps</button></div>
            )}
                </div>
                <div className="tg-wellness__habits-count"><strong>{today.habits.length}</strong><span>Habits logged</span></div>
              </div>
              <div className="tg-wellness__fields tg-wellness__energy">
            <label className="tg-label">Energy
              <select value={today.energy || ''} disabled={busy} onChange={(e) => act('e', e.target.value)}>
                <option value="" disabled>Select energy</option>
                <option value="low">Low</option>
                <option value="okay">Okay</option>
                <option value="great">Great</option>
              </select>
            </label>
              </div>
            </div>
          </div>

          <div>
            <p className="tg-muted tg-wellness__hint">Today’s habits</p>
            <div className="tg-row">
              {HABITS.map(([id, label]) => {
                const done = today.habits.includes(label);
                return (
                  <button key={id} type="button" className={`tg-secondary${done ? ' tg-wellness__done' : ''}`}
                    disabled={busy || done} aria-pressed={done} onClick={() => act('h', id)}>
                    {done ? '✓ ' : ''}{label}
                  </button>
                );
              })}
            </div>
          </div>

          <details className="tg-details">
            <summary>Last 7 days</summary>
            <ul className="tg-plan">
              {data.days.map((d) => (
                <li key={d.date}>
                  <strong>{new Date(`${d.date}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })}</strong>
                  <span>
                    {d.waterMl.toLocaleString()} ml water · {d.steps.toLocaleString()} steps
                    {d.habits.length ? ` · ${d.habits.join(', ')}` : ''}
                    {d.energy ? ` · Energy: ${d.energy}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}
