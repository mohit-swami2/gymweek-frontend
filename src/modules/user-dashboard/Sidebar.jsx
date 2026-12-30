import { useEffect, useState } from 'react';
import { LayoutDashboard, CalendarDays, ClipboardList, TrendingUp, User, LogOut, Flame, Dumbbell, History, Trophy } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { fitnessApi } from '../../common/api/fitnessApi.js';
import { LogoutConfirmModal } from '../../common/components/LogoutConfirmModal.jsx';
import { STREAK_EVENT } from './streakEvents.js';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'planner', label: 'Weekly Plan', icon: CalendarDays },
  { id: 'log', label: 'Log Workout', icon: ClipboardList },
  { id: 'history', label: 'History', icon: History },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'trophies', label: 'Trophies', icon: Trophy },
];

// Logging out removes live workout drafts (see purgeLocalData).
function hasWorkoutDraft() {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith('gymweek_live_draft_'));
  } catch {
    return false;
  }
}

export function Sidebar({ activeView, onNavigate }) {
  const { user, logout } = useAuth();
  const [streak, setStreak] = useState(user?.currentStreak || 0);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const askLogout = () => { setHasDraft(hasWorkoutDraft()); setConfirmLogout(true); };

  useEffect(() => {
    let cancelled = false;
    let request = 0;
    const refresh = (event) => {
      const id = ++request;
      if (typeof event?.detail?.currentStreak === 'number') {
        setStreak(event.detail.currentStreak);
        return;
      }
      fitnessApi.getStreak()
        .then((res) => {
          if (!cancelled && id === request) setStreak(res.data[0]?.currentStreak || 0);
        })
        .catch(() => {});
    };
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    // The dashboard response already includes the streak and announces it.
    if (activeView !== 'dashboard') refresh();
    window.addEventListener(STREAK_EVENT, refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener(STREAK_EVENT, refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeView]);

  return (
    <aside className="user-sidebar">
      <div className="user-sidebar__brand">
        <div className="user-sidebar__logo-icon">
          <Dumbbell size={18} color="#080808" strokeWidth={2.5} />
        </div>
        <span className="gymweek-logo">GYM<span>WEEK</span></span>
      </div>

      <div className="user-sidebar__streak">
        <Flame size={23} />
        <div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, color: 'var(--color-primary)' }}>
            {streak} DAY STREAK
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>{streak > 0 ? "You're on fire. Keep it up!" : 'Check in to start your streak'}</div>
        </div>
      </div>

      <nav className="user-sidebar__nav" aria-label="Training navigation">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button key={id} type="button" aria-current={active ? 'page' : undefined} onClick={() => onNavigate(id)} style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
              borderRadius: '8px', border: active ? '1px solid rgba(200,255,0,0.2)' : '1px solid transparent',
              background: active ? 'rgba(200,255,0,0.1)' : 'transparent',
              color: active ? 'var(--color-primary)' : 'var(--muted-foreground)',
              fontWeight: active ? 600 : 400, fontSize: '0.875rem', cursor: 'pointer', width: '100%', textAlign: 'left',
            }}>
              <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="user-sidebar__motivation">
        <Dumbbell size={22} />
        <strong>Every rep counts.</strong>
        <p>Show up for yourself. Progress follows consistency.</p>
      </div>
      <div className="user-sidebar__footer">
        <button type="button" onClick={() => onNavigate('profile')} style={{
          display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', width: '100%',
          borderRadius: '8px', border: activeView === 'profile' ? '1px solid rgba(200,255,0,0.2)' : '1px solid transparent',
          background: activeView === 'profile' ? 'rgba(200,255,0,0.1)' : 'transparent',
          color: activeView === 'profile' ? 'var(--color-primary)' : 'var(--muted-foreground)', cursor: 'pointer',
        }}>
          <div className="user-sidebar__avatar" aria-hidden="true">
            {user?.name ? user.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() : <User size={14} />}
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--foreground)' }}>{user?.name}</div>
            <div style={{ fontSize: '0.68rem' }}>View profile</div>
          </div>
        </button>
        <button type="button" onClick={askLogout} style={{
          display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', marginTop: '4px',
          background: 'none', border: 'none', color: 'var(--muted-foreground)', fontSize: '0.875rem', cursor: 'pointer', width: '100%',
        }}>
          <LogOut size={16} /> Logout
        </button>
      </div>
      <button type="button" className="user-sidebar__mobile-logout" onClick={askLogout} aria-label="Logout">
        <LogOut size={19} />
      </button>
      <nav className="user-mobile-nav" aria-label="Mobile navigation">
        {[...navItems, { id: 'profile', label: 'Profile', icon: User }].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={activeView === id ? 'active' : ''}
            aria-current={activeView === id ? 'page' : undefined}
            onClick={() => onNavigate(id)}
          >
            <Icon size={20} strokeWidth={activeView === id ? 2.5 : 2} />
            <span>{{ dashboard: 'Home', planner: 'Plan', log: 'Log', history: 'History', progress: 'Progress', profile: 'Profile' }[id] || label}</span>
          </button>
        ))}
      </nav>
      <LogoutConfirmModal
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={logout}
        message={hasDraft
          ? 'Are you sure you want to log out? Your unsaved workout draft on this device will be cleared.'
          : undefined}
      />
    </aside>
  );
}
