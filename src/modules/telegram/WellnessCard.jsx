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

const GOALS = [
  { key: 'workoutsPerWeek', label: 'Workouts per week', min: 1, max: 7, placeholder: 'e.g. 3' },
  { key: 'waterGoalMl', label: 'Water per day (ml)', min: 500, max: 5000, placeholder: 'e.g. 2000' },
  { key: 'stepsGoal', label: 'Steps per day', min: 1000, max: 50000, placeholder: 'e.g. 8000' },
];

const percent = (value, target) => Math.min(100, (value / target) * 100);

function GoalProgress({ label, value, target, detail }) {
  return (
    <div className="tg-goal">
      <div className="tg-goal__head"><strong>{label}</strong><span>{detail}</span></div>
      <div className="tg-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(value, target)}>
        <span style={{ width: `${percent(value, target)}%` }} />
      </div>
    </div>
  );
}

export function WellnessCard({ mini = false }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState('');
  const [editingSteps, setEditingSteps] = useState(false);
  const [goalForm, setGoalForm] = useState(null);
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
      const [result] = await tgApi('/wellness', { method: 'POST', mini, body: { action, value: action === 'steps' ? String(Number(value)) : value } });
      const { goals, ...day } = result || {};
      const updated = result ? day : null;
      if (action === 'steps') setEditingSteps(false);
      if (updated && data?.days?.some((d) => d.date === updated.date)) {
        setData((prev) => ({ ...prev, goals: goals || prev.goals, days: prev.days.map((d) => (d.date === updated.date ? { ...d, ...updated } : d)) }));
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

  const saveGoals = async (e) => {
    e.preventDefault();
    if (busyRef.current) return;
    if (!checkAll(GOALS.map((g) => validateNumber(goalForm[g.key], g.label, { min: g.min, max: g.max, integer: true })))) return;
    busyRef.current = true;
    setBusy(true);
    ++request.current;
    try {
      const body = Object.fromEntries(GOALS.map((g) => [g.key, Number(goalForm[g.key]) || 0]));
      const [goals] = await tgApi('/goals', { method: 'PUT', mini, body });
      setData((prev) => ({ ...prev, goals }));
      setGoalForm(null);
      toast.success('Goals saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const today = data?.days?.[0];
  const goals = data?.goals;
  const waterTarget = goals?.waterTargetMl || 2000;
  const hasGoals = Boolean(goals && GOALS.some((g) => goals[g.key]));
  const editGoals = () => setGoalForm(Object.fromEntries(GOALS.map((g) => [g.key, goals[g.key] ? String(goals[g.key]) : ''])));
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
                    <span style={{ height: `${percent(today.waterMl, waterTarget)}%` }} />
                  </div>
                </div>
              </div>
              <div>
                <div className="tg-progress" role="progressbar" aria-label="Water intake" aria-valuemin={0} aria-valuemax={waterTarget} aria-valuenow={Math.min(today.waterMl, waterTarget)}>
                  <span style={{ width: `${percent(today.waterMl, waterTarget)}%` }} />
                </div>
                <p className="tg-muted tg-wellness__hint">{goals?.waterGoalMl
                    ? (today.waterMl >= waterTarget ? `Goal reached: ${waterTarget.toLocaleString()} ml.` : `Your goal: ${waterTarget.toLocaleString()} ml. ${(waterTarget - today.waterMl).toLocaleString()} ml to go.`)
                    : 'Suggested goal: 2,000 ml. Adjust to your thirst and personal needs.'}</p>
              </div>
          <div className="tg-row">
            <button type="button" className="tg-primary" disabled={busy} onClick={() => act('w', 250)}><Droplets size={15} /> +250 ml</button>
            <button type="button" className="tg-primary" disabled={busy} onClick={() => act('w', 500)}><Droplets size={15} /> +500 ml</button>
            <button type="button" className="tg-secondary" disabled={busy || !today.waterMl} onClick={() => act('u')}>Undo water</button>
          </div>

            </div>
            <div className="tg-wellness__side">
              <div className="tg-wellness__stats">
                <div className="tg-wellness__steps"><strong>{today.steps.toLocaleString()}</strong><span>{goals?.stepsGoal ? `Steps today · goal ${goals.stepsGoal.toLocaleString()}` : 'Steps today'}</span>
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

          {goals && (
            <div className="tg-goals">
              <div className="tg-goals__head">
                <h3>Weekly goals</h3>
                {!goalForm && <button type="button" className="tg-secondary" disabled={busy} onClick={editGoals}>{hasGoals ? 'Edit goals' : 'Set goals'}</button>}
              </div>
              {goalForm ? (
                <form className="tg-stack" onSubmit={saveGoals} noValidate>
                  <div className="tg-goals__grid">
                    {GOALS.map((g) => (
                      <label key={g.key} className="tg-label">{g.label}
                        <input type="number" min={g.min} max={g.max} step="1" placeholder={g.placeholder} value={goalForm[g.key]}
                          onChange={(e) => setGoalForm((f) => ({ ...f, [g.key]: e.target.value }))} />
                      </label>
                    ))}
                  </div>
                  <p className="tg-muted">Leave a field empty to skip that goal. Goals repeat each week.</p>
                  <div className="tg-row">
                    <button type="submit" className="tg-primary" disabled={busy}>Save goals</button>
                    <button type="button" className="tg-secondary" disabled={busy} onClick={() => setGoalForm(null)}>Cancel</button>
                  </div>
                </form>
              ) : hasGoals ? (
                <div className="tg-goals__grid">
                  {goals.workoutsPerWeek > 0 && <GoalProgress label="Workouts" value={goals.workoutsDone} target={goals.workoutsPerWeek} detail={`${goals.workoutsDone} of ${goals.workoutsPerWeek} this week`} />}
                  {goals.waterGoalMl > 0 && <GoalProgress label="Water" value={goals.waterDaysMet} target={7} detail={`Goal met ${goals.waterDaysMet} of 7 days`} />}
                  {goals.stepsGoal > 0 && <GoalProgress label="Steps" value={goals.stepsDaysMet} target={7} detail={`Goal met ${goals.stepsDaysMet} of 7 days`} />}
                </div>
              ) : <p className="tg-muted">Set a target for workouts, water, or steps. No workout plan needed.</p>}
            </div>
          )}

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
