/** Pure decision logic for when to check for trophies and when to celebrate. */

export const HINT_KEY = 'gymweek_trophy_hint';
export const HINT_TTL_MS = 24 * 60 * 60 * 1000;

export const readHint = (storage, userId, now = Date.now()) => {
  try {
    const hint = JSON.parse(storage.getItem(HINT_KEY));
    if (!hint || hint.userId !== String(userId) || now - hint.at > HINT_TTL_MS) return null;
    return hint;
  } catch {
    return null;
  }
};

export const writeHint = (storage, userId, progress, now = Date.now()) => {
  try {
    storage.setItem(HINT_KEY, JSON.stringify({
      userId: String(userId),
      at: now,
      streak: progress.currentStreak,
      next: progress.nextThreshold ?? null,
      pending: progress.pendingCelebrations?.length > 0,
    }));
  } catch { /* Storage unavailable. */ }
};

export const clearPendingHint = (storage, userId) => {
  const hint = readHint(storage, userId);
  if (!hint) return;
  try { storage.setItem(HINT_KEY, JSON.stringify({ ...hint, pending: false })); } catch { /* Storage unavailable. */ }
};

/** Only call the API when a new trophy or a waiting celebration is possible. */
export const shouldCheck = (hint, streak) => {
  if (!hint || hint.pending) return true;
  if (hint.next == null) return false;
  if (typeof streak !== 'number') return true;
  return streak >= hint.next;
};

const BUSY = '[role="dialog"], [role="alertdialog"], .modal-overlay, .gw-sk-page, .gwt-sk, [data-gw-loading]';
const LOG_DONE = '.workout-log__complete, .bulk-log .comparison-panel, .workout-log__empty--done';
const LOG_IDLE = '.workout-log__empty';

/**
 * Whether a celebration may appear now.
 * `justFinished` is true when a workout was completed on this visit to the log page.
 */
export const isSafeMoment = (doc, view, { justFinished = false } = {}) => {
  if (doc.visibilityState === 'hidden') return false;
  if (doc.querySelector(BUSY)) return false;
  const el = doc.activeElement;
  if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return false;
  if (view === 'planner') return false;
  if (view === 'log') return Boolean(doc.querySelector(justFinished ? LOG_DONE : `${LOG_DONE}, ${LOG_IDLE}`));
  return true;
};

/** Rebuilds the full collection view from the compact API response. */
export const expandCollection = (catalog, { unlocked = {}, progress }) => {
  const achievements = catalog.map((def, index) => {
    const unlockedAt = unlocked[def.key] || null;
    const target = def.threshold;
    const current = unlockedAt ? target : Math.min(target, progress.currentStreak || 0);
    return {
      ...def,
      artwork: def.artwork || def.key,
      animation: def.animation || def.key,
      level: index + 1,
      unlocked: Boolean(unlockedAt),
      unlockedAt,
      progress: { current, target, remaining: target - current, percent: Math.round((current / target) * 100) },
    };
  });
  return {
    achievements,
    current: achievements[progress.level - 1] || null,
    next: achievements.find((a) => !a.unlocked) || null,
    progress,
  };
};
