import { Fragment } from 'react';

const sourceLabel = (s) => (s === 'telegram' ? 'Telegram' : 'Website');

export function ComparisonPanel({ comparison, embedded = false }) {
  if (!comparison) return null;

  return (
    <div className={`comparison-panel${embedded ? ' comparison-panel--embedded' : ' card'}`}>
      <h2>Planned vs Actual</h2>
      <div className="comparison-panel__scores">
        <div className="comparison-panel__score">
          <span>Completion</span>
          <strong>{comparison.completionPercent}%</strong>
        </div>
        <div className="comparison-panel__score">
          <span>Adherence</span>
          <strong>{comparison.adherenceScore}</strong>
        </div>
        <div className="comparison-panel__score">
          <span>Skipped sets</span>
          <strong>{comparison.skippedSets}</strong>
        </div>
        <div className="comparison-panel__score">
          <span>Missed sets</span>
          <strong>{comparison.missedSets}</strong>
        </div>
      </div>

      <div className="tg-report">
        <span>
          {[
            comparison.mood ? `Mood: ${comparison.mood}` : null,
            comparison.durationMinutes != null ? `Duration: ${comparison.durationMinutes} min` : null,
            comparison.loggingMode ? (comparison.loggingMode === 'live' ? 'Live tracking' : 'After gym') : null,
            `Logged via: ${sourceLabel(comparison.source)}`,
            comparison.lastUpdatedVia && comparison.lastUpdatedVia !== comparison.source
              ? `Last updated via: ${sourceLabel(comparison.lastUpdatedVia)}` : null,
          ].filter(Boolean).join(' · ')}
        </span>
        <span>Volume: {(comparison.totalActualVolume || 0).toLocaleString()} kg actual / {(comparison.totalPlannedVolume || 0).toLocaleString()} kg planned</span>
        {comparison.checkIn && (
          <span>🔥 Daily check-in · Streak day {comparison.checkIn.streakDay}{comparison.checkIn.note ? ` · ${comparison.checkIn.note}` : ''}</span>
        )}
        {comparison.skipReason && <span>Skip reason: {comparison.skipReason}</span>}
      </div>

      {comparison.overallNote && (
        <p className="comparison-panel__note"><em>{comparison.overallNote}</em></p>
      )}

      <div className="comparison-panel__exercises">
        {comparison.exercises?.map((ex, i) => (
          <div key={`${ex.exerciseId || ex.name}-${i}`} className="comparison-panel__exercise">
            <div className="comparison-panel__exercise-head">
              <strong>{ex.name}</strong>
              <span>{ex.skipped ? 'Skipped' : `${ex.completionPercent}%`}</span>
            </div>
            {ex.plannedNotes && <p className="comparison-panel__ex-note">Plan note: {ex.plannedNotes}</p>}
            {ex.restSeconds != null && <p className="comparison-panel__ex-note">Planned rest: {ex.restSeconds}s</p>}
            {ex.sets?.map((s, j) => (
              <Fragment key={`${s.setIndex}-${j}`}>
                <div className="comparison-panel__set-row">
                  <span>Set {s.setIndex}{s.extra ? ' (extra)' : ''}</span>
                  <span>
                    {ex.skipped || s.skipped ? 'Skipped'
                      : s.completed ? `${s.actualWeight ?? 0}kg × ${s.actualReps ?? 0}`
                        : 'Not completed'}
                  </span>
                  <span className={s.weightDiff < 0 ? 'comparison-panel__down' : ''}>
                    {s.completed && s.weightDiff !== 0 && !s.skipped ? `${s.weightDiff > 0 ? '+' : ''}${s.weightDiff}kg` : ''}
                  </span>
                </div>
                <div className="comparison-panel__set-detail">
                  {[
                    s.setType || 'normal',
                    s.extra ? null : `Target ${s.targetWeight ?? 0}kg × ${s.targetReps ?? 0}`,
                    s.rpe != null ? `RPE ${s.rpe}/10` : null,
                    !s.completed && (s.actualWeight != null || s.actualReps != null)
                      ? `Entered ${s.actualWeight ?? '–'}kg × ${s.actualReps ?? '–'}` : null,
                    s.note ? `Note: ${s.note}` : null,
                  ].filter(Boolean).join(' · ')}
                </div>
              </Fragment>
            ))}
            {ex.note && <p className="comparison-panel__ex-note">{ex.note}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
