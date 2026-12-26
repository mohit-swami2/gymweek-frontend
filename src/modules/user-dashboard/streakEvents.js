export const STREAK_EVENT = 'gymweek:streak-updated';

export function notifyStreakUpdated(currentStreak) {
  window.dispatchEvent(new CustomEvent(STREAK_EVENT, {
    detail: { currentStreak: typeof currentStreak === 'number' ? currentStreak : undefined },
  }));
}
