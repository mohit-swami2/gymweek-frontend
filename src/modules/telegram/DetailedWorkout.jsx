import { LIMITS, SET_TYPES, checkAll, firstError, clampInput, clampNumber, clampExerciseLogs, validateDuration, validateNote, validateMood, validateWeight, validateReps, validateRpe, validateOption, validateSetNote, validateSkipReason } from '../../common/utils/validation.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Check, ChevronDown, ChevronUp, Download, Plus, SkipForward, Trash2, Trophy } from 'lucide-react';
import { PageHero } from '../../common/components/PageHero.jsx';
import { notifyStreakUpdated } from '../user-dashboard/streakEvents.js';
import { tgApi, download } from './telegramApi.js';
import { beginDeferredButtonAction, finishDeferredButtonActions, takeDeferredButtonActions } from '../../common/utils/buttonLoading.js';
import { ExerciseMedia } from '../workout-logger/ExerciseMedia.jsx';

const MOODS = [
  ['terrible', '😫'], ['bad', '🙁'], ['ok', '😐'], ['good', '🙂'], ['great', '🔥'],
];

const numeric = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

// Autosave must never send values the API rejects, so out-of-range input is clamped.
function payload(s) {
  const duration = numeric(s.durationMinutes);
  return {
    version: s.version,
    overallNote: (s.overallNote || '').slice(0, LIMITS.note),
    mood: s.mood || null,
    durationMinutes: duration === null ? null : clampNumber(Math.round(duration), 1, LIMITS.duration),
    exerciseLogs: clampExerciseLogs(s.exerciseLogs, { integerReps: true }).map((e) => ({
      exerciseId: e.exerciseId?._id || e.exerciseId,
      skipped: Boolean(e.skipped),
      note: e.note || '',
      setLogs: e.setLogs.map((set, j) => ({
        setIndex: j + 1,
        setType: set.setType || 'normal',
        targetWeight: numeric(set.targetWeight),
        targetReps: numeric(set.targetReps),
        actualWeight: numeric(set.actualWeight),
        actualReps: numeric(set.actualReps),
        completed: Boolean(set.completed),
        skipped: Boolean(set.skipped),
        note: set.note || '',
        rpe: numeric(set.rpe),
        ...(set.extra ? { extra: true } : {}),
      })),
    })),
  };
}

function validateWorkout(s) {
  return firstError(
    validateDuration(s.durationMinutes, true),
    validateNote(s.overallNote, 'Workout note'),
    validateMood(s.mood),
    s.exerciseLogs.map((e) => {
      const name = e.exerciseId?.name || 'Exercise';
      return firstError(
        validateNote(e.note, `${name} note`),
        e.setLogs.map((set, j) => {
          const at = `${name}, set ${j + 1}`;
          return firstError(
            validateWeight(set.actualWeight, `${at} weight`),
            validateReps(set.actualReps, `${at} reps`, true),
            validateRpe(set.rpe, `${at} effort`),
            validateOption(set.setType, SET_TYPES, 'Set type', { required: false }),
            validateSetNote(set.note, `${at} note`),
          );
        }),
      );
    }),
  );
}

export function DetailedWorkout({ initialSession, mini = false, onBack, onChanged }) {
  const [session, setSession] = useState(initialSession);
  const [saveState, setSaveState] = useState('saved');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(0);
  const [result, setResult] = useState(null);
  const [readOnly, setReadOnly] = useState(initialSession.status === 'completed' && !initialSession.hasEditDraft);
  const [finishing, setFinishing] = useState(false);
  const [skipReason, setSkipReason] = useState('');
  const [skipping, setSkipping] = useState(false);

  const current = useRef(initialSession);
  const dirty = useRef(false);
  const timer = useRef(null);
  const chain = useRef(Promise.resolve());
  const revision = useRef(0);
  const version = useRef(initialSession.version);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const finishLoading = takeDeferredButtonActions();
    const run = async () => {
      if (!dirty.current) return true;
      const snapshot = current.current;
      const rev = revision.current;
      setSaveState('saving');
      try {
        const body = { ...payload(snapshot), version: version.current };
        const [saved] = await tgApi(`/sessions/${snapshot._id}`, { method: 'PUT', body, mini });
        version.current = saved.version;
        if (revision.current === rev) {
          dirty.current = false;
          setSaveState('saved');
        }
        setError('');
        return true;
      } catch (err) {
        setSaveState('error');
        setError(err.message);
        return false;
      }
    };
    const next = chain.current.then(run, run);
    chain.current = next;
    next.then(finishLoading, finishLoading);
    return next;
  }, [mini]);

  const change = (mutate) => {
    const copy = structuredClone(current.current);
    mutate(copy);
    current.current = copy;
    revision.current += 1;
    dirty.current = true;
    setSession(copy);
    setSaveState('pending');
    clearTimeout(timer.current);
    beginDeferredButtonAction();
    timer.current = setTimeout(flush, 700);
  };

  useEffect(() => {
    const beforeUnload = (e) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      clearTimeout(timer.current);
      if (dirty.current) flush();
      else finishDeferredButtonActions();
    };
  }, [flush]);

  const reload = async () => {
    try {
      const [s] = await tgApi(`/sessions/${current.current._id}`, { mini, fresh: true });
      current.current = s;
      version.current = s.version;
      dirty.current = false;
      setSession(s);
      setError('');
      setSaveState('saved');
      setReadOnly(s.status === 'completed' && !s.hasEditDraft);
    } catch (err) { toast.error(err.message); }
  };

  const setField = (i, j, patch) => change((s) => {
    const set = s.exerciseLogs[i].setLogs[j];
    Object.assign(set, patch);
  });

  const complete = (set) => {
    set.completed = true;
    set.skipped = false;
    if (set.actualWeight == null || set.actualWeight === '') set.actualWeight = set.targetWeight ?? 0;
    if (set.actualReps == null || set.actualReps === '') set.actualReps = Math.round(set.targetReps ?? 0);
  };

  const finish = async () => {
    if (!checkAll(validateWorkout(current.current))) return;
    const remaining = current.current.exerciseLogs.reduce((n, e) => n + (e.skipped ? 0
      : e.setLogs.filter((s) => !s.completed && !s.skipped).length), 0);
    if (remaining && !window.confirm(`${remaining} set(s) are not logged. Save this as a partial workout?`)) return;
    setFinishing(true);
    try {
      clearTimeout(timer.current);
      await chain.current;
      const ok = await flush();
      if (!ok) return;
      const [res] = await tgApi(`/sessions/${current.current._id}/finish`, {
        method: 'POST',
        mini,
        body: { workout: { ...payload(current.current), version: version.current } },
      });
      current.current = res.session;
      version.current = res.session.version;
      setSession(res.session);
      setResult(res);
      setReadOnly(true);
      notifyStreakUpdated();
      toast.success('Workout saved to GymWeek');
      if (mini) window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
      setError(err.message);
    } finally {
      setFinishing(false);
    }
  };

  const back = async () => {
    if (dirty.current || saveState === 'saving') {
      const ok = await flush();
      if (!ok && !window.confirm('Some changes could not be saved. Leave this workout?')) return;
    }
    onBack?.();
  };

  const pdf = async () => {
    try {
      const blob = await tgApi(`/sessions/${session._id}/pdf`, { mini, blob: true });
      download(blob, 'gymweek-workout.pdf');
    } catch (err) { toast.error(err.message); }
  };

  const action = async (name) => {
    try {
      const [s] = await tgApi(`/sessions/${session._id}/${name}`, { method: 'POST', mini, body: {} });
      current.current = s;
      version.current = s.version;
      dirty.current = false;
      setSession(s);
      setReadOnly(s.status === 'completed');
      setSaveState('saved');
      setError('');
    } catch (err) { toast.error(err.message); }
  };

  const skipWorkout = async () => {
    if (!checkAll(validateSkipReason(skipReason))) return;
    try {
      if (!(await flush())) return;
      const [s] = await tgApi(`/sessions/${session._id}/skip`, { method: 'POST', mini, body: { reason: skipReason } });
      current.current = s;
      version.current = s.version;
      setSession(s);
      setSkipping(false);
    } catch (err) { toast.error(err.message); }
  };

  let total = 0;
  let done = 0;
  let volume = 0;
  session.exerciseLogs.forEach((e) => e.setLogs.forEach((s) => {
    total += 1;
    if (!e.skipped && s.completed) {
      done += 1;
      volume += (Number(s.actualWeight) || 0) * (Number(s.actualReps) || 0);
    }
  }));

  if (session.status === 'skipped') {
    return (
      <div className="tg-stack">
        <button type="button" className="tg-back" onClick={back}>← Back</button>
        <div className="tg-card">
          <h2>Workout skipped</h2>
          <p>{session.skipReason || 'No reason provided.'}</p>
          <button type="button" className="tg-primary" onClick={() => action('restore')}>Restore workout</button>
        </div>
      </div>
    );
  }

  return (
    <div className="tg-stack tg-detail">
      <PageHero
        className="training-hero"
        eyebrow={`${session.date} · ${session.loggingMode === 'live' ? 'Live workout' : 'After gym'}`}
        title={readOnly ? 'Workout complete' : session.status === 'completed' ? 'Edit workout' : 'Your workout'}
        description="Track every set, your effort, and how the workout felt."
        actions={(
          <>
            <button type="button" className="tg-back training-hero__primary" onClick={back}><ArrowLeft size={16} /> Back</button>
            <button type="button" className="tg-secondary" onClick={pdf}><Download size={16} /> PDF report</button>
          </>
        )}
      />

      <section className="tg-detail-overview" aria-label="Workout statistics">
        <div className="tg-metrics">
          <div><strong>{done}/{total}</strong><span>Sets done</span></div>
          <div><strong>{Math.round(volume).toLocaleString()}</strong><span>kg lifted</span></div>
          <div><strong>{total ? Math.round(done / total * 100) : 0}%</strong><span>Complete</span></div>
          <div><strong>{session.durationMinutes ? `${session.durationMinutes} min` : '—'}</strong><span>Duration</span></div>
        </div>
        <div className="tg-topbar">
          <div className="tg-progress" role="progressbar" aria-label="Workout completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={total ? Math.round(done / total * 100) : 0}>
            <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
          {!readOnly && (
            <span className={`tg-save tg-save--${saveState}`} role="status">
              {{ saved: '✓ Saved', pending: 'Unsaved changes', saving: 'Saving…', error: 'Save failed' }[saveState]}
            </span>
          )}
        </div>
      </section>

      {result && (
        <section className="tg-card tg-celebrate">
          <Trophy size={28} />
          <h2>Saved to GymWeek</h2>
          <p>Adherence {result.comparison?.adherenceScore ?? 0}% · Your dashboard, history, and reports are updated.</p>
          {result.newPRs?.map((p) => <p key={p}>🥇 New record: {p}</p>)}
          {result.badges?.map((p) => <p key={p}>🎖 New badge: {p}</p>)}
        </section>
      )}

      {error && (
        <div className="tg-error" role="alert">
          <span>{error}</span>
          <div className="tg-row">
            <button type="button" className="tg-secondary" onClick={flush}>Retry save</button>
            <button type="button" className="tg-secondary" onClick={reload}>Reload latest</button>
          </div>
        </div>
      )}

      <div className="tg-layout">
      <div className="tg-stack tg-layout__main">
      {!readOnly && (
        <button type="button" className="tg-secondary" onClick={() => change((s) => {
          s.exerciseLogs.forEach((e) => {
            if (!e.skipped) e.setLogs.forEach((set) => { if (!set.completed && !set.skipped) complete(set); });
          });
        })}>⚡ Mark remaining sets as planned</button>
      )}

      {session.exerciseLogs.map((e, i) => {
        const exDone = e.setLogs.filter((s) => s.completed).length;
        const expanded = open === i;
        return (
          <section className={`tg-card tg-exercise${e.skipped ? ' tg-exercise--skipped' : ''}`} key={`${e.exerciseId?._id || e.exerciseId}-${i}`}>
            <button type="button" className="tg-exercise__head" onClick={() => setOpen(expanded ? -1 : i)} aria-expanded={expanded}>
              <span className="tg-index">{e.skipped ? '–' : exDone === e.setLogs.length && exDone > 0 ? '✓' : i + 1}</span>
              <span className="tg-exercise__title">
                <strong>{e.exerciseId?.name || 'Exercise'}</strong>
                <small>{e.skipped ? 'Skipped' : `${exDone}/${e.setLogs.length} sets`}{e.restSeconds != null ? ` · ${e.restSeconds}s rest` : ''}</small>
              </span>
              {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {expanded && (
              <div className="tg-exercise__body">
                {(e.exerciseId?.mediaPreviewUrl || e.exerciseId?.instructions) && (
                  <details className="tg-details">
                    <summary>Exercise guide</summary>
                    {e.exerciseId?.mediaPreviewUrl && <ExerciseMedia exercise={e.exerciseId} alt={e.exerciseId.name} />}
                    {e.exerciseId?.instructions && <p>{e.exerciseId.instructions}</p>}
                  </details>
                )}
                {e.plannedNotes && <p className="tg-muted">Plan note: {e.plannedNotes}</p>}

                {!readOnly && (
                  <div className="tg-row">
                    {!e.skipped && (
                      <button type="button" className="tg-secondary" onClick={() => change((s) => {
                        s.exerciseLogs[i].setLogs.forEach((set) => { if (!set.completed && !set.skipped) complete(set); });
                      })}><Check size={15} /> Complete remaining</button>
                    )}
                    <button type="button" className="tg-secondary" onClick={() => change((s) => {
                      const ex = s.exerciseLogs[i];
                      ex.skipped = !ex.skipped;
                      ex.setLogs.forEach((set) => {
                        set.skipped = ex.skipped;
                        if (ex.skipped) set.completed = false;
                      });
                    })}><SkipForward size={15} /> {e.skipped ? 'Undo skip' : 'Skip exercise'}</button>
                  </div>
                )}

                {!e.skipped && e.setLogs.map((set, j) => (
                  <div className={`tg-set${set.completed ? ' tg-set--done' : ''}${set.skipped ? ' tg-set--skipped' : ''}`} key={j}>
                    <div className="tg-set__head">
                      <strong>Set {j + 1}</strong>
                      <small>{set.extra ? 'Extra set' : `Target ${set.targetWeight ?? 0} kg × ${set.targetReps ?? 0}`}</small>
                    </div>
                    <fieldset disabled={readOnly}>
                      <div className="tg-grid">
                        <label>Weight (kg)
                          <input type="number" inputMode="decimal" min="0" max="2000" step="0.5"
                            placeholder={String(set.targetWeight ?? 0)} value={set.actualWeight ?? ''}
                            onChange={(ev) => setField(i, j, { actualWeight: clampInput(ev.target.value, 0, LIMITS.weight) })} />
                        </label>
                        <label>Reps
                          <input type="number" inputMode="numeric" min="0" max="10000" step="1"
                            placeholder={String(set.targetReps ?? 0)} value={set.actualReps ?? ''}
                            onChange={(ev) => setField(i, j, { actualReps: clampInput(ev.target.value, 0, LIMITS.reps, { integer: true }) })} />
                        </label>
                        <label>Effort (RPE)
                          <select value={set.rpe ?? ''} onChange={(ev) => setField(i, j, { rpe: clampInput(ev.target.value, 1, 10, { integer: true }) })}>
                            <option value="">Not set</option>
                            {Array.from({ length: 10 }, (_, n) => <option key={n + 1} value={n + 1}>{n + 1}/10</option>)}
                          </select>
                        </label>
                        <label>Set type
                          <select value={set.setType || 'normal'} onChange={(ev) => SET_TYPES.includes(ev.target.value) && setField(i, j, { setType: ev.target.value })}>
                            <option value="warmup">Warm-up</option>
                            <option value="normal">Normal</option>
                            <option value="dropset">Drop set</option>
                            <option value="failure">Failure</option>
                          </select>
                        </label>
                      </div>
                      <input className="tg-full" aria-label={`Set ${j + 1} note`} maxLength={500}
                        placeholder="Set note (optional)" value={set.note || ''}
                        onChange={(ev) => setField(i, j, { note: ev.target.value })} />
                      <div className="tg-row">
                        <button type="button" className={set.completed ? 'tg-primary tg-grow' : 'tg-secondary tg-grow'}
                          onClick={() => change((s) => {
                            const target = s.exerciseLogs[i].setLogs[j];
                            if (target.completed) target.completed = false;
                            else complete(target);
                          })}><Check size={15} /> {set.completed ? 'Done' : 'Mark done'}</button>
                        <button type="button" className="tg-secondary"
                          onClick={() => setField(i, j, { skipped: !set.skipped, completed: false })}>
                          {set.skipped ? 'Undo skip' : 'Skip'}
                        </button>
                        {set.extra && !readOnly && (
                          <button type="button" className="tg-secondary" aria-label="Remove extra set"
                            onClick={() => change((s) => { s.exerciseLogs[i].setLogs.splice(j, 1); })}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </fieldset>
                  </div>
                ))}

                {!readOnly && !e.skipped && (
                  <button type="button" className="tg-secondary" onClick={() => checkAll(e.setLogs.length >= LIMITS.sets ? `An exercise can have at most ${LIMITS.sets} sets` : '') && change((s) => {
                    const sets = s.exerciseLogs[i].setLogs;
                    const last = sets[sets.length - 1];
                    sets.push({
                      setIndex: sets.length + 1, setType: 'normal', extra: true,
                      targetWeight: 0, targetReps: 0,
                      actualWeight: last?.actualWeight ?? last?.targetWeight ?? 0,
                      actualReps: last?.actualReps ?? last?.targetReps ?? 10,
                      completed: false, skipped: false, note: '', rpe: null,
                    });
                  })}><Plus size={15} /> Add extra set</button>
                )}
                <label className="tg-label">Exercise note
                  <textarea maxLength={2000} rows={2} disabled={readOnly} value={e.note || ''}
                    onChange={(ev) => change((s) => { s.exerciseLogs[i].note = ev.target.value; })} />
                </label>
              </div>
            )}
          </section>
        );
      })}

      </div>
      <div className="tg-stack tg-layout__aside">
      <section className="tg-card tg-summary">
        <h2>Workout summary</h2>
        <fieldset disabled={readOnly}>
          <div className="tg-label">How did it feel?</div>
          <div className="tg-moods">
            {MOODS.map(([m, emoji]) => (
              <button type="button" key={m} className={session.mood === m ? 'active' : ''}
                aria-pressed={session.mood === m} onClick={() => change((s) => { s.mood = m; })}>
                <span>{emoji}</span><small>{m}</small>
              </button>
            ))}
          </div>
          <label className="tg-label">Duration (minutes)
            <input type="number" min="1" max="1440" step="1" inputMode="numeric"
              placeholder="Enter duration" value={session.durationMinutes ?? ''}
              onChange={(ev) => change((s) => { s.durationMinutes = clampInput(ev.target.value, 1, LIMITS.duration, { integer: true }); })} />
          </label>
          <label className="tg-label">Workout note
            <textarea rows={3} maxLength={2000} value={session.overallNote || ''}
              onChange={(ev) => change((s) => { s.overallNote = ev.target.value; })} />
          </label>
        </fieldset>
      </section>

      {readOnly ? (
        <div className="tg-row">
          <button type="button" className="tg-primary tg-grow" onClick={() => { setReadOnly(false); setResult(null); }}>Edit workout</button>
          <button type="button" className="tg-secondary tg-grow" onClick={pdf}><Download size={16} /> PDF report</button>
        </div>
      ) : (
        <>
          <button type="button" className="tg-primary tg-finish" disabled={finishing} onClick={finish}>
            <Trophy size={18} /> {finishing ? 'Saving…' : session.status === 'completed' ? 'Save updated workout' : 'Finish & save workout'}
          </button>
          {session.status === 'completed' && (
            <button type="button" className="tg-secondary" onClick={async () => {
              clearTimeout(timer.current);
              await chain.current;
              await action('discard');
            }}>Discard changes</button>
          )}
          {session.status !== 'completed' && (
            skipping ? (
              <div className="tg-card">
                <label className="tg-label">Reason for skipping (optional)
                  <textarea rows={2} maxLength={500} value={skipReason} onChange={(e) => setSkipReason(e.target.value)} />
                </label>
                <div className="tg-row">
                  <button type="button" className="tg-secondary" onClick={skipWorkout}>Confirm skip</button>
                  <button type="button" className="tg-secondary" onClick={() => setSkipping(false)}>Cancel</button>
                </div>
              </div>
            ) : <button type="button" className="tg-secondary tg-danger" onClick={() => setSkipping(true)}>Skip entire workout</button>
          )}
        </>
      )}
      </div>
      </div>
    </div>
  );
}
