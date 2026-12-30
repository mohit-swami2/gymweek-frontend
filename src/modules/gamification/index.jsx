/**
 * Entry point kept in the main bundle. Everything else in this module loads on demand,
 * and any failure here stays contained.
 */
import { Component, Suspense, lazy, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { STREAK_EVENT } from '../user-dashboard/streakEvents.js';
import { TrophySkeleton } from './TrophySkeleton.jsx';
import './entry.css';

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error) { console.warn('Trophies unavailable:', error?.message); }

  render() { return this.state.failed ? this.props.fallback ?? null : this.props.children; }
}

const Nothing = () => null;
const loadWatcher = () => import('./CelebrationWatcher.jsx');
const Watcher = lazy(() => loadWatcher().catch(() => ({ default: Nothing })));

function Unavailable() {
  return (
    <div className="gwt-entry" role="status">
      <p>Trophies are unavailable right now.</p>
      <button type="button" onClick={() => window.location.reload()}>Try again</button>
    </div>
  );
}
const Collection = lazy(() => import('./TrophyCollection.jsx').catch(() => ({ default: Unavailable })));

export { TrophySkeleton };

export function TrophyCollectionPage() {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  useEffect(() => {
    // Fetch data while the page code is still downloading.
    if (userId) import('./gamificationApi.js').then((api) => api.fetchCollection(String(userId))).catch(() => {});
  }, [userId]);

  return (
    <Boundary fallback={<Unavailable />}>
      <Suspense fallback={<TrophySkeleton />}>
        <Collection />
      </Suspense>
    </Boundary>
  );
}

export function TrophyCelebrations({ view, onOpenCollection }) {
  const { user, authMeta } = useAuth();
  const [ready, setReady] = useState(false);
  const [initial] = useState(() => ({ streak: undefined }));
  const userId = user?._id || user?.id;
  const enabled = Boolean(userId) && !authMeta?.isImpersonating;

  useEffect(() => {
    if (!enabled) return undefined;
    // Remember updates that arrive before the watcher has loaded.
    const remember = (e) => { initial.streak = e.detail?.currentStreak; initial.seen = true; };
    window.addEventListener(STREAK_EVENT, remember);
    const start = () => setReady(true);
    const idle = window.requestIdleCallback;
    const handle = idle ? idle(start, { timeout: 2500 }) : setTimeout(start, 1200);
    return () => {
      window.removeEventListener(STREAK_EVENT, remember);
      if (idle) window.cancelIdleCallback(handle); else clearTimeout(handle);
    };
  }, [enabled, initial]);

  if (!enabled || !ready) return null;
  return (
    <Boundary>
      <Suspense fallback={null}>
        <Watcher
          key={userId}
          userId={String(userId)}
          view={view}
          knownStreak={Math.max(user.currentStreak || 0, user.longestStreak || 0)}
          initial={initial}
          onOpenCollection={onOpenCollection}
        />
      </Suspense>
    </Boundary>
  );
}
