import { WellnessCard } from '../telegram/WellnessCard.jsx';
import { tgApi } from '../telegram/telegramApi.js';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Trophy, CalendarDays, Play, CheckCircle2, Zap, AlertTriangle, ClipboardList, Download, Dumbbell, History, ArrowUpRight, Layers3 } from 'lucide-react';
import { FitnessArtwork } from '../../common/components/FitnessArtwork.jsx';
import { AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { toast } from 'sonner';
import { ChartCard } from '../../common/components/ChartCard.jsx';
import { CelebrationModal } from '../../common/components/CelebrationModal.jsx';
import { fitnessApi } from '../../common/api/fitnessApi.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { getSplitLabel } from '../planner/splitTemplates.js';
import { getCurrentMedal } from '../planner/streakMedals.js';
import { ExportSheetModal } from '../export/ExportSheetModal.jsx';
import { SelectWeekModal } from '../workout-logger/SelectWeekModal.jsx';
import { getMondayOfWeek, toLocalDateString, isCurrentWeek } from '../../common/utils/dateUtils.js';
import { DashboardSkeleton } from './DashboardSkeleton.jsx';
import { getDateForPlanDay } from '../workout-logger/planUtils.js';
import { notifyStreakUpdated } from './streakEvents.js';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function sessionInPlanWeek(session, weekStart) {
  if (!weekStart) return false;
  const start = new Date(weekStart);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const d = new Date(session.sessionDate);
  return d >= start && d < end;
}

export function DashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [plan, setPlan] = useState(null);
  const [streakInfo, setStreakInfo] = useState(null);
  const [volumeData, setVolumeData] = useState([]);
  const [todaySession, setTodaySession] = useState(null);
  const [sessionSummary, setSessionSummary] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [weekSessions, setWeekSessions] = useState([]);
  const [prs, setPrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkInModal, setCheckInModal] = useState(null);
  const [adherence, setAdherence] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [bulkDraft, setBulkDraft] = useState(null);
  const [weekModalOpen, setWeekModalOpen] = useState(false);
  const [weekModalMode, setWeekModalMode] = useState('bulk');
  const [startingWorkout, setStartingWorkout] = useState(false);
  const startingRef = useRef(false);
  const checkInRef = useRef(false);

  const loadData = () => {
    const weekStart = getMondayOfWeek();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const from = toLocalDateString(weekStart);
    const to = toLocalDateString(weekEnd);
    const fallback = () => {
    return Promise.all([
          fitnessApi.getSummary(),
          fitnessApi.getCurrentPlan(),
          fitnessApi.getVolumeProgress({ range: '4w', groupBy: 'week' }),
          fitnessApi.getTodaySession(),
          fitnessApi.getTodaySessionSummary(),
          fitnessApi.getStreak(),
          fitnessApi.getAdherence({ range: '4w' }),
          fitnessApi.getSessions({ limit: 5, sortBy: 'sessionDate', sortOrder: 'desc', status: 'completed' }),
          fitnessApi.getPRs({ limit: 4 }),
          fitnessApi.getSessions({
            from: toLocalDateString(weekStart),
            to: toLocalDateString(weekEnd),
            status: 'completed',
            limit: 50,
          }),
        ]);
    };
    return fitnessApi.getDashboard({ from, to })
      .then((res) => {
        const d = res.data[0];
        return [d.summary, d.plan, d.volume, d.todaySession, d.todaySummary, d.streak, d.adherence, d.recentSessions, d.prs, d.weekSessions];
      })
      .catch((err) => {
        if (err.status === 404) return fallback();
        throw err;
      })
      .then(([sumRes, planRes, volRes, sessionRes, summaryRes, streakRes, adhRes, recentRes, prRes, weekRes]) => {
      setSummary(sumRes.data[0]);
      setPlan(planRes.data[0] || null);
      setVolumeData(volRes.data[0]?.data || []);
      setTodaySession(sessionRes.data[0] || null);
      setSessionSummary(summaryRes.data[0] || null);
      setStreakInfo(streakRes.data[0]);
      notifyStreakUpdated(streakRes.data[0]?.currentStreak || 0);
      setAdherence(adhRes.data[0]);
      setRecentSessions(recentRes.data || []);
      setWeekSessions(weekRes.data || []);
      setPrs(prRes.data[0]?.prs || []);
      setBulkDraft(summaryRes.data[0]?.bulkDraft || null);
    });
  };

  useEffect(() => {
    // Requested alongside the dashboard so both travel in one call.
    tgApi('/wellness').catch(() => {});
    loadData()
      .catch((err) => { toast.error(err.message); notifyStreakUpdated(); })
      .finally(() => setLoading(false));
  }, []);

  const handleCheckIn = async () => {
    if (checkInRef.current) return;
    checkInRef.current = true;
    try {
      const res = await fitnessApi.checkIn({});
      const data = res.data[0];
      notifyStreakUpdated(data?.currentStreak);
      if (data?.streakMessage === 'Already checked in today') {
        toast.info('You already checked in today!');
        return;
      }
      await loadData();
      setCheckInModal({
        title: data?.streakReset ? 'Fresh Start!' : 'Checked In!',
        subtitle: data?.streakMessage,
        streak: data?.currentStreak,
        quote: data?.motivationalQuote?.text,
        quoteAuthor: data?.motivationalQuote?.author,
        warning: data?.streakWarning,
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      checkInRef.current = false;
    }
  };

  const getTodayWorkout = () => {
    if (!plan?._id || !plan.weekStart || !isCurrentWeek(plan.weekStart)) return null;
    const dayOfWeek = DAY_KEYS[(new Date().getDay() + 6) % 7];
    const day = plan.days?.find((d) => d.dayOfWeek === dayOfWeek);
    if (!day || day.isRestDay || !day.plannedExercises?.length) return null;
    const sessionDate = getDateForPlanDay(plan.weekStart, dayOfWeek);
    if (sessionDate !== toLocalDateString(new Date())) return null;
    return { plan, dayOfWeek, sessionDate };
  };

  const openAnotherDay = (mode) => {
    setWeekModalMode(mode);
    setWeekModalOpen(true);
  };

  const handleLogWorkout = async () => {
    if (startingRef.current) return;
    if (bulkDraft) {
      navigate('/log', { state: { bulkSession: bulkDraft, mode: 'bulk' } });
      return;
    }
    const today = getTodayWorkout();
    if (today) {
      await openTodayWorkout('bulk', today);
      return;
    }
    openAnotherDay('bulk');
  };

  const handleStartWorkout = async () => {
    if (startingRef.current) return;
    if (todaySession?.status === 'inProgress') {
      navigate('/log', { state: { session: todaySession, mode: 'live' } });
      return;
    }
    const today = getTodayWorkout();
    if (today) {
      await openTodayWorkout('live', today);
      return;
    }
    openAnotherDay('live');
  };

  const openTodayWorkout = async (mode, selection) => {
    startingRef.current = true;
    setStartingWorkout(true);
    try {
      const { plan: todayPlanData, dayOfWeek, sessionDate } = selection;
      if (mode === 'live') {
        const res = await fitnessApi.startSession({ planId: todayPlanData._id, dayOfWeek, sessionDate });
        navigate('/log', { state: { session: res.data[0], mode: 'live', plan: todayPlanData } });
      } else {
        const res = await fitnessApi.prepareSession({ planId: todayPlanData._id, dayOfWeek, sessionDate });
        const loaded = res.data[0];
        if (loaded?.status === 'completed') {
          toast.info('Opening your logged workout for editing');
        }
        navigate('/log', { state: { bulkSession: loaded, mode: 'bulk' } });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      startingRef.current = false;
      setStartingWorkout(false);
    }
  };

  const handleWeekConfirm = async ({ plan, dayOfWeek, sessionDate }) => {
    setWeekModalOpen(false);
    try {
      if (weekModalMode === 'live') {
        const res = await fitnessApi.startSession({ planId: plan._id, dayOfWeek, sessionDate });
        await loadData();
        navigate('/log', { state: { session: res.data[0], mode: 'live', plan } });
        return;
      }
      const res = await fitnessApi.prepareSession({ planId: plan._id, dayOfWeek, sessionDate });
      const loaded = res.data[0];
      if (loaded?.status === 'completed') {
        toast.info('Opening your logged workout for editing');
      }
      navigate('/log', { state: { bulkSession: loaded, mode: 'bulk' } });
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <DashboardSkeleton />;

  const currentStreak = streakInfo?.currentStreak ?? summary?.currentStreak ?? 0;
  const currentMedal = getCurrentMedal(currentStreak);

  const todayKey = DAY_KEYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const todayCompleted = sessionSummary?.sessions?.find(
    (s) => s.status === 'completed' && s.dayOfWeek === todayKey,
  );

  const weekData = DAY_KEYS.map((key, i) => {
    const day = plan?.days?.find((d) => d.dayOfWeek === key);
    const completed = weekSessions.some(
      (s) => s.dayOfWeek === key && sessionInPlanWeek(s, plan?.weekStart),
    );
    return {
      day: DAY_LABELS[i],
      key,
      date: new Date(getMondayOfWeek().getFullYear(), getMondayOfWeek().getMonth(), getMondayOfWeek().getDate() + i),
      completed,
      rest: day?.isRestDay,
      today: new Date().getDay() === (i === 6 ? 0 : i + 1),
      focus: day?.focus,
    };
  });

  const todayPlan = plan?.days?.find((d) => d.dayOfWeek === todayKey);

  const plannedDays = weekData.filter((d) => !d.rest && d.focus).length;
  const completedDays = weekData.filter((d) => d.completed).length;
  const statCards = [
    { label: 'WORKOUTS THIS WEEK', value: String(summary?.thisWeek?.count || 0), sub: plannedDays ? `of ${plannedDays} planned` : 'sessions', icon: Flame, style: 1,
      percent: plannedDays ? Math.min(100, completedDays / plannedDays * 100) : 0 },
    { label: 'TOTAL VOLUME', value: `${((summary?.thisWeek?.volume || 0) / 1000).toFixed(1)}K`, sub: 'kg this week', icon: Trophy, style: 2,
      percent: summary?.lastWeek?.volume > 0 ? Math.min(100, (summary?.thisWeek?.volume || 0) / summary.lastWeek.volume * 100) : (summary?.thisWeek?.volume > 0 ? 100 : 0) },
    { label: 'COMPLETION', value: `${adherence?.avgCompletionPercent ?? '—'}%`, sub: 'avg per workout', icon: CheckCircle2, style: 4,
      percent: Number(adherence?.avgCompletionPercent || 0) },
  ];

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'GOOD MORNING';
    if (h < 17) return 'GOOD AFTERNOON';
    return 'GOOD EVENING';
  };

  return (
    <div className="dashboard-page">
      {streakInfo?.streakWarning && !streakInfo?.checkedInToday && (
        <div className={`streak-warning streak-warning--${streakInfo.streakWarning.type}`}>
          <AlertTriangle size={18} />
          <div>
            <strong>{streakInfo.streakWillReset ? 'Streak at risk — will reset!' : 'Streak warning'}</strong>
            <p>{streakInfo.streakWarning.message}</p>
          </div>
          <button type="button" className="btn-primary" onClick={handleCheckIn} style={{ flexShrink: 0 }}>
            Check In Now
          </button>
        </div>
      )}

      <div className="dashboard-page__header">
        <div>
          <h2 className="dashboard-greeting" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '2.2rem', letterSpacing: '0.02em', lineHeight: 1 }}>
            {greeting()}, {user?.name?.split(' ')[0]?.toUpperCase()}
          </h2>
          <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>
            {plan?.splitType ? `${getSplitLabel(plan.splitType)} · ` : ''}
            {todayPlan?.isRestDay ? 'Rest day' : (todayPlan?.focus || 'Set up your split in Planner')}
            {' · '}{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
        </div>
        <div className="dashboard-page__actions">
          <button type="button" className="btn-secondary" onClick={() => setExportOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Download size={14} /> Sheet
          </button>
          <button type="button" className="btn-secondary" onClick={handleCheckIn} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Zap size={14} /> Check In
          </button>
          {!todayCompleted && !(todayPlan && !todayPlan.isRestDay && todayPlan.plannedExercises?.length > 0) && todaySession?.status !== 'inProgress' && (
            <button type="button" className="btn-secondary" onClick={handleStartWorkout} disabled={startingWorkout} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Play size={14} /> Live
            </button>
          )}
        </div>
      </div>

      <div className="dashboard-hero-grid">
        <section className="dashboard-hero" aria-label="Today's workout">
          <div className="dashboard-hero__content">
            <span className="dashboard-hero__eyebrow"><span /> {todayCompleted ? 'SESSION COMPLETED' : "TODAY'S WORKOUT"}</span>
            <h1>{todayPlan?.isRestDay ? 'Recover. Recharge. Return stronger.' : todayPlan?.focus || 'Make today count.'}</h1>
            <p>{todayCompleted
              ? 'Another session in the books. Every workout brings you closer to your goals.'
              : todayPlan?.isRestDay
                ? 'Take time to recover. Your next strong session starts with rest.'
                : todayPlan?.plannedExercises?.length
                  ? 'Your plan is ready. Bring your energy and make every rep count.'
                  : 'Build your weekly plan and take the next step toward a stronger you.'}</p>
            {todayPlan && !todayPlan.isRestDay && todayPlan.plannedExercises?.length > 0 && (
              <div className="dashboard-hero__meta">
                <span><Dumbbell size={15} /> {todayPlan.plannedExercises.length} exercises</span>
                <span><Layers3 size={15} /> {todayPlan.plannedExercises.reduce((n, e) => n + (e.sets?.length || 0), 0)} total sets</span>
              </div>
            )}
            <div className="dashboard-hero__actions">
              {!todayCompleted && (todayPlan && !todayPlan.isRestDay && todayPlan.plannedExercises?.length > 0 || todaySession?.status === 'inProgress') ? (
                <button type="button" className="dashboard-hero__primary" onClick={handleStartWorkout} disabled={startingWorkout}>
                  <Play size={16} fill="currentColor" /> {startingWorkout ? 'Opening workout…' : todaySession?.status === 'inProgress' ? 'Continue workout' : 'Start workout'}
                </button>
              ) : todayCompleted ? (
                <button type="button" className="dashboard-hero__primary" onClick={() => navigate('/progress')}>
                  View progress <ArrowUpRight size={17} />
                </button>
              ) : (
                <button type="button" className="dashboard-hero__primary" onClick={() => navigate('/planner')}>
                  {plan ? 'View weekly plan' : 'Create your plan'} <ArrowUpRight size={17} />
                </button>
              )}
              <button type="button" className="dashboard-hero__secondary" onClick={handleLogWorkout} disabled={startingWorkout}>
                <ClipboardList size={16} /> {bulkDraft ? 'CONTINUE LOG' : 'LOG WORKOUT'}
              </button>
            </div>
            <div className="dashboard-hero__alternatives">
              <button type="button" disabled={startingWorkout} onClick={() => openAnotherDay('live')}>
                <CalendarDays size={14} /> Start live on another day
              </button>
              <button type="button" disabled={startingWorkout} onClick={() => openAnotherDay('bulk')}>
                Log another day
              </button>
            </div>
          </div>
          <FitnessArtwork className="dashboard-hero__art" />
        </section>
        <div className="card dashboard-week">
          <div className="dashboard-week__top">
            <span className="dashboard-eyebrow">CONSISTENCY CLUB</span>
            <span className="dashboard-week__flame"><Flame size={20} /></span>
          </div>
          <div className="dashboard-week__streak">
            <strong>{currentStreak}</strong>
            <div><b>day streak</b><span>{currentMedal.name} level</span></div>
          </div>
          <div className="dashboard-week__progress">
            <p>{completedDays} of {plannedDays} workout{plannedDays === 1 ? '' : 's'} completed this week</p>
            <div className="training-progress" role="progressbar" aria-label="Weekly workouts completed" aria-valuemin={0} aria-valuemax={Math.max(plannedDays, 1)} aria-valuenow={Math.min(completedDays, Math.max(plannedDays, 1))}>
              <span style={{ width: `${plannedDays ? Math.min(100, completedDays / plannedDays * 100) : 0}%` }} />
            </div>
          </div>
          <button type="button" className="dashboard-week__link" onClick={() => navigate('/planner')}>
            View weekly plan <ArrowUpRight size={16} />
          </button>
        </div>
      </div>

      {todayCompleted && (
        <div className="card dashboard-today-done">
          <CheckCircle2 size={20} color="var(--color-primary)" />
          <div>
            <strong>Today&apos;s workout logged</strong>
            <p>{todayCompleted.totalVolume?.toLocaleString()} kg · {todayCompleted.loggingMode === 'bulk' ? 'Post-gym log' : 'Live session'}</p>
          </div>
          <button type="button" className="btn-secondary" onClick={() => navigate('/history')}>
            <History size={14} /> History
          </button>
        </div>
      )}

      <div className="dashboard-stats">
        {statCards.map(({ label, value, sub, icon: Icon, style, percent: rawPercent }) => {
          const percent = Math.max(0, Math.min(100, rawPercent));
          return (
            <div key={label} className={`card dashboard-stat dashboard-stat--${style}`}>
              <div className="dashboard-stat__text">
                <div className="dashboard-stat__label">{label}</div>
                <div className="dashboard-stat__value">{value}</div>
                <div className="dashboard-stat__sub">{sub}</div>
              </div>
              <div className="dashboard-stat__ring" aria-hidden="true">
                <svg viewBox="0 0 64 64">
                  <circle className="dashboard-stat__track" cx="32" cy="32" r="27" />
                  <circle className="dashboard-stat__progress" cx="32" cy="32" r="27" pathLength="100" strokeDasharray={`${percent} 100`} />
                </svg>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {plan && (
        <section className="card dashboard-lineup" aria-labelledby="dashboard-lineup-title">
          <div className="dashboard-today-plan__head">
            <h2 id="dashboard-lineup-title">Your weekly lineup</h2>
            <button type="button" className="dashboard-text-link" onClick={() => navigate('/planner')}>Open planner <ArrowUpRight size={16} /></button>
          </div>
          <div className="dashboard-week__days">
            {weekData.map((d) => (
              <button
                type="button"
                key={d.day}
                className={`dashboard-week__day${d.today ? ' is-today' : ''}${d.completed ? ' is-completed' : ''}${d.rest ? ' is-rest' : ''}`}
                aria-current={d.today ? 'date' : undefined}
                aria-label={`${d.day} ${d.date.getDate()}: ${d.rest ? 'Rest' : (d.focus || 'No workout')}${d.completed ? ', completed' : ''}. Open planner`}
                onClick={() => navigate('/planner', { state: { planId: plan._id, dayOfWeek: d.key } })}
              >
                <span className="dashboard-week__label">{d.day}</span>
                <span className="dashboard-week__mark">
                  <span>{d.date.getDate()}</span>
                  {d.completed && <CheckCircle2 size={12} className="dashboard-week__check" />}
                </span>
                <span className="dashboard-week__focus" title={d.focus}>{d.rest ? 'Rest' : (d.focus || '—')}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {todayPlan && !todayPlan.isRestDay && todayPlan.plannedExercises?.length > 0 && (
        <div className="card dashboard-today-plan">
          <div className="dashboard-today-plan__head">
            <div>
              <h2>Today&apos;s exercises</h2>
            </div>
          </div>
          <div className="dashboard-today-plan__list">
          {todayPlan.plannedExercises.map((pe, i) => (
            <div key={pe.exerciseId?._id || pe.exerciseId} className="dashboard-exercise">
              <span className="dashboard-exercise__number">{String(i + 1).padStart(2, '0')}</span>
              <span className="dashboard-exercise__name">
                {pe.exerciseId?.name || 'Exercise'}
                {(pe.exerciseId?.muscleGroupData?.name || pe.exerciseId?.muscleGroup?.name || pe.exerciseId?.equipmentType) && (
                  <small>{[pe.exerciseId?.muscleGroupData?.name || pe.exerciseId?.muscleGroup?.name, pe.exerciseId?.equipmentType].filter(Boolean).join(' · ')}</small>
                )}
              </span>
              <span className="dashboard-exercise__detail">
                {pe.sets?.length || 0} × {pe.sets?.[0]?.targetReps ?? 0}
                <b>{pe.sets?.[0]?.targetWeight || 0} kg</b>
              </span>
            </div>
          ))}
          </div>
        </div>
      )}

      <WellnessCard />

      <div className="dashboard-detail-grid">
        <div className="card dashboard-recent">
          <div className="dashboard-recent__head">
            <h3 className="dashboard-section-title"><History size={16} /> Recent sessions</h3>
            <button type="button" className="dashboard-text-link" onClick={() => navigate('/history')}>View all <ArrowUpRight size={16} /></button>
          </div>
          {recentSessions.length === 0 ? (
            <p className="dashboard-recent__empty">No sessions yet — log your first workout.</p>
          ) : (
            <ul className="dashboard-recent__list">
              {recentSessions.map((s) => (
                <li key={s._id}>
                  <button type="button" className="dashboard-recent__item" onClick={() => navigate(`/workout/${s._id}`)}>
                    <span>{new Date(s.sessionDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                    <span className="dashboard-recent__day">{s.dayOfWeek}</span>
                    <strong>{s.totalVolume?.toLocaleString()} kg</strong>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

      </div>

      <div className="dashboard-charts">
        <div className="dashboard-chart"><ChartCard title="Volume Trend" subtitle="Last 4 weeks">
          <AreaChart data={volumeData}>
            <defs>
              <linearGradient id="dashboardVolumeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} />
            <XAxis dataKey="periodLabel" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }} />
            <Area type="monotone" dataKey="totalVolume" stroke="var(--color-primary)" fill="url(#dashboardVolumeGradient)" fillOpacity={1} strokeWidth={3} />
          </AreaChart>
        </ChartCard></div>

        {prs.length > 0 && (
          <div className="card dashboard-prs">
            <h3 className="dashboard-section-title"><Trophy size={16} /> Latest PRs</h3>
            <ul className="dashboard-prs__list">
              {prs.map((pr) => (
                <li key={pr._id}>
                  <Dumbbell size={14} />
                  <span>{pr.exerciseId?.name}</span>
                  <strong>{pr.maxWeight} kg</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <ExportSheetModal open={exportOpen} onClose={() => setExportOpen(false)} planId={plan?._id} />

      <SelectWeekModal
        open={weekModalOpen}
        onClose={() => setWeekModalOpen(false)}
        onConfirm={handleWeekConfirm}
        title={weekModalMode === 'live' ? 'Start live session' : 'Log workout progress'}
        confirmLabel={weekModalMode === 'live' ? 'Start session' : 'Load workout'}
      />

      <CelebrationModal
        open={!!checkInModal}
        onClose={() => setCheckInModal(null)}
        title={checkInModal?.title}
        subtitle={checkInModal?.subtitle}
        streak={checkInModal?.streak}
        quote={checkInModal?.quote}
        quoteAuthor={checkInModal?.quoteAuthor}
        primaryLabel="Let's Go!"
        primaryAction={() => setCheckInModal(null)}
      />
    </div>
  );
}
