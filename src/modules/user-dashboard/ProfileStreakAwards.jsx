import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { fitnessApi } from '../../common/api/fitnessApi.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { STREAK_MEDALS, getCurrentMedal, getNextMedal } from '../planner/streakMedals.js';
import { StreakMedalBadge } from '../planner/StreakMedalBadge.jsx';
import { StreakAwardModal } from '../planner/StreakAwardModal.jsx';
import '../planner/streak-award-modal.css';

export function ProfileStreakAwards() {
  const { user } = useAuth();
  const [currentStreak, setCurrentStreak] = useState(user?.currentStreak ?? 0);
  const [selectedMedal, setSelectedMedal] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () => fitnessApi.getStreak()
      .then((res) => {
        if (!cancelled) {
          setCurrentStreak(res.data[0]?.currentStreak ?? 0);
          setError(false);
        }
      })
      .catch(() => { if (!cancelled) setError(true); });
    load();
    window.addEventListener('gymweek:streak-updated', load);
    return () => {
      cancelled = true;
      window.removeEventListener('gymweek:streak-updated', load);
    };
  }, [attempt]);

  const currentMedal = getCurrentMedal(currentStreak);
  const nextMedal = getNextMedal(currentStreak);

  return (
    <>
      {error && (
        <p className="tg-error" role="alert">
          Could not refresh your streak awards.
          <button type="button" className="btn-secondary" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
        </p>
      )}
  <div className="card medals-section">
    <div className="medals-section__head">
      <div>
        <h3>Streak Awards</h3>
        <span className="medals-section__streak">{currentStreak} day streak · {currentMedal.name}</span>
      </div>
      <button
        type="button"
        className="medals-section__current"
        onClick={() => setSelectedMedal({ medal: currentMedal, earned: currentStreak >= currentMedal.min, isCurrent: true })}
        aria-label={`View ${currentMedal.name} award`}
      >
        <StreakMedalBadge tier={currentMedal.tier} earned size="sm" active />
      </button>
    </div>
    <div className="medals-section__grid">
      {STREAK_MEDALS.filter((m) => m.min > 0).map((medal, i) => {
        const earned = currentStreak >= medal.min;
        const isCurrent = currentMedal.min === medal.min;
        return (
          <motion.button
            key={medal.min}
            type="button"
            className={`medal-card medal-card--${medal.tier}${earned ? ' medal-card--earned' : ''}${isCurrent ? ' medal-card--active' : ''}`}
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: earned ? -8 : -4, scale: earned ? 1.05 : 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ delay: i * 0.07, duration: 0.45, type: 'spring', stiffness: 260 }}
            onClick={() => setSelectedMedal({ medal, earned, isCurrent })}
          >
            {earned && <span className="medal-card__ring" aria-hidden />}
            {earned && <span className="medal-card__shimmer" aria-hidden />}
            <motion.div
              animate={isCurrent ? { y: [0, -4, 0] } : {}}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <StreakMedalBadge tier={medal.tier} earned={earned} active={isCurrent} size="md" />
            </motion.div>
            <strong className="medal-card__name">{medal.name}</strong>
            <span className="medal-card__days">{medal.min}+ days</span>
            {isCurrent && <span className="medal-card__badge">Current</span>}
            {!earned && <span className="medal-card__locked">Tap to preview</span>}
          </motion.button>
        );
      })}
    </div>
    {nextMedal && (
      <p className="medals-section__next">
        <span className="medals-section__next-bar">
          <span
            className="medals-section__next-fill"
            style={{ width: `${Math.min(100, (currentStreak / nextMedal.min) * 100)}%` }}
          />
        </span>
        <span>{nextMedal.min - currentStreak} more day{nextMedal.min - currentStreak === 1 ? '' : 's'} to unlock{' '}
        <strong>{nextMedal.name}</strong></span>
      </p>
    )}
  </div>

  <StreakAwardModal
    open={!!selectedMedal}
    onClose={() => setSelectedMedal(null)}
    medal={selectedMedal?.medal}
    earned={selectedMedal?.earned}
    isCurrent={selectedMedal?.isCurrent}
    currentStreak={currentStreak}
  />

    </>
  );
}
