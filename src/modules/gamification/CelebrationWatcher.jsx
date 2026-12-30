import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { STREAK_EVENT } from '../user-dashboard/streakEvents.js';
import { clearPendingHint, isSafeMoment, readHint, shouldCheck } from './celebrationGate.js';
import { claimCelebration, fetchProgress, invalidateCollection, onProgress, storage } from './gamificationApi.js';

const loadPopup = () => import('./UnlockPopup.jsx');
const UnlockPopup = lazy(loadPopup);

const POLL_MS = 500;
const SETTLE_TICKS = 3; // 1.5s of calm before interrupting
const MAX_TICKS = 240; // stop waiting after two minutes; the next navigation resumes

const shown = new Set();

export default function CelebrationWatcher({ userId, view, knownStreak, initial, onOpenCollection }) {
  const [queue, setQueue] = useState([]);
  const [active, setActive] = useState(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const finishedRef = useRef(false);
  const blockedRef = useRef(false);
  const claimingRef = useRef(false);
  const aliveRef = useRef(true);

  const id = useCallback((key) => `${userId}:${key}`, [userId]);

  useEffect(() => {
    aliveRef.current = true;
    let timer;
    let lastCheck = 0;

    const check = () => {
      lastCheck = Date.now();
      fetchProgress(userId).catch(() => {});
    };
    const maybeCheck = (streak) => {
      if (shouldCheck(readHint(storage(), userId), streak)) check();
    };

    const off = onProgress((progress, owner) => {
      if (owner !== userId) return;
      blockedRef.current = Boolean(progress.activeWorkout);
      setQueue((progress.pendingCelebrations || []).filter((a) => !shown.has(id(a.key))));
    });

    const onStreak = (e) => {
      const streak = e.detail?.currentStreak;
      const onLog = viewRef.current === 'log';
      if (onLog) finishedRef.current = true;
      const hint = readHint(storage(), userId);
      if (!hint || streak !== hint.streak) invalidateCollection();
      clearTimeout(timer);
      if (onLog && typeof streak !== 'number') {
        // Post-workout processing is still running on the server.
        timer = setTimeout(() => maybeCheck(undefined), 4000);
      } else {
        maybeCheck(streak);
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > 5 * 60000 && readHint(storage(), userId)?.pending) check();
    };

    window.addEventListener(STREAK_EVENT, onStreak);
    document.addEventListener('visibilitychange', onVisible);

    const hint = readHint(storage(), userId);
    if (initial.seen) maybeCheck(initial.streak);
    else if (!hint) {
      // New users have nothing to unlock yet; the first streak update will check.
      if (knownStreak > 0) check();
    } else if (viewRef.current !== 'dashboard') maybeCheck(knownStreak);

    return () => {
      aliveRef.current = false;
      clearTimeout(timer);
      off();
      window.removeEventListener(STREAK_EVENT, onStreak);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // knownStreak and initial only matter on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, id]);

  const prevView = useRef(view);
  useEffect(() => {
    if (prevView.current === view) return;
    prevView.current = view;
    finishedRef.current = false;
    // A workout that was holding the celebration back may be over now.
    if (blockedRef.current && view !== 'log' && view !== 'trophies') fetchProgress(userId).catch(() => {});
  }, [view, userId]);

  const next = queue[0];
  useEffect(() => {
    if (!next || active) return undefined;
    if (blockedRef.current && view !== 'trophies') return undefined;
    let calm = 0;
    let ticks = 0;
    const safe = () => isSafeMoment(document, viewRef.current, { justFinished: finishedRef.current });

    const timer = setInterval(() => {
      ticks += 1;
      if (ticks > MAX_TICKS) { clearInterval(timer); return; }
      if (claimingRef.current) return;
      calm = safe() ? calm + 1 : 0;
      if (calm < SETTLE_TICKS) return;

      claimingRef.current = true;
      const drop = () => {
        shown.add(id(next.key));
        if (queue.length === 1) clearPendingHint(storage(), userId);
        if (aliveRef.current) setQueue((q) => q.filter((a) => a.key !== next.key));
      };
      // Load the popup before claiming so a failed download keeps the celebration for later.
      loadPopup()
        .then((mod) => mod.preload(next))
        .then(() => {
          if (!aliveRef.current || !safe()) { calm = 0; return; }
          return claimCelebration(next.key).then((claimed) => {
            drop();
            if (claimed && aliveRef.current) setActive(next);
          });
        })
        .catch(() => clearInterval(timer))
        .finally(() => { claimingRef.current = false; });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [next, queue.length, active, view, userId, id]);

  const close = useCallback(() => setActive(null), []);
  const open = useCallback(() => { setActive(null); onOpenCollection?.(); }, [onOpenCollection]);

  if (!active) return null;
  return (
    <Suspense fallback={null}>
      <UnlockPopup key={active.key} achievement={active} onClose={close} onViewCollection={view === 'trophies' ? null : open} />
    </Suspense>
  );
}
