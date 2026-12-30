import { useEffect, useId, useMemo, useRef } from 'react';
import { Flame, Trophy } from 'lucide-react';
import { TrophyDialog } from './TrophyDialog.jsx';
import { TrophyArt, themeVars } from './TrophyArt.jsx';
import { LottiePlayer } from './LottiePlayer.jsx';
import { hasAnimation, loadAnimation, loadPlayer, prefersReducedMotion } from './animationLoader.js';
import { getEffects, rarityLabel } from './effects.js';
import './gamification.css';

const animationFor = (fx) => (hasAnimation(fx.animation) ? fx.animation : fx.design.key);

/** Warms up the animation without holding the popup back for long. */
export const preload = (achievement) => {
  if (prefersReducedMotion()) return Promise.resolve();
  const fx = getEffects(achievement);
  loadAnimation(fx.celebration).catch(() => {});
  const ready = Promise.all([loadPlayer(), loadAnimation(animationFor(fx))]).catch(() => {});
  return Promise.race([ready, new Promise((r) => { setTimeout(r, 1500); })]);
};

function Counter({ value, delay, duration }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (prefersReducedMotion()) { el.textContent = value; return undefined; }
    let frame;
    el.textContent = '0';
    const timer = setTimeout(() => {
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        el.textContent = String(Math.round(value * (1 - (1 - p) ** 3)));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [value, delay, duration]);
  return <span ref={ref} aria-hidden="true">{value}</span>;
}

function Particles({ count, kind }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    '--x': `${(i * 61.8) % 100}%`,
    '--y': `${(i * 37.3) % 100}%`,
    '--s': `${3 + ((i * 7) % 6)}px`,
    '--d': `${5 + ((i * 13) % 7)}s`,
    '--delay': `${-((i * 1.7) % 10)}s`,
    '--drift': `${((i * 29) % 120) - 60}px`,
    '--a': `${(i / count) * 360}deg`,
  })), [count]);
  return (
    <div className={`gwt-particles gwt-particles--${kind}`}>
      {items.map((style, i) => <i key={i} style={style} data-layer={i % 3} />)}
    </div>
  );
}

export default function UnlockPopup({ achievement, onClose, onViewCollection }) {
  const titleId = useId();
  const fx = useMemo(() => getEffects(achievement), [achievement]);
  const { design, timeline: tl } = fx;
  const compact = typeof window !== 'undefined' && window.innerWidth < 640;
  const style = {
    ...themeVars(design),
    '--t-trophy': `${tl.trophy}ms`, '--t-glow': `${tl.glow}ms`, '--t-title': `${tl.title}ms`,
    '--t-count': `${tl.count}ms`, '--t-message': `${tl.message}ms`, '--t-finale': `${tl.finale}ms`,
  };

  const backdrop = (
    <>
      <div className="gwt-aura" />
      {fx.rays > 1 && <div className="gwt-aura gwt-aura--alt" />}
      {fx.rays > 2 && <div className="gwt-aura gwt-aura--alt2" />}
      {Array.from({ length: fx.rays }, (_, i) => <div key={i} className={`gwt-rays gwt-rays--${i}`} />)}
      <Particles count={compact ? Math.round(fx.count * 0.6) : fx.count} kind={fx.particles} />
      <div className="gwt-flash" />
      <div className="gwt-sweep" />
    </>
  );

  return (
    <TrophyDialog
      labelledBy={titleId}
      onClose={onClose}
      className={`gwt-unlock gwt-fx--${design.fx} gwt-reveal--${fx.reveal}`}
      style={style}
      backdrop={backdrop}
    >
      <div className="gwt-unlock__body">
        <div className="gwt-unlock__stage">
          <div className="gwt-unlock__halo" />
          <div className="gwt-unlock__trophy">
            <LottiePlayer name={animationFor(fx)} fallback={<TrophyArt artwork={design.key} />} />
          </div>
          <div className="gwt-unlock__floor" />
        </div>
        <div className="gwt-unlock__copy">
          <div className="gwt-unlock__eyebrow gwt-step-title">
            <Trophy size={15} /> Trophy unlocked
            <span className="gwt-rarity">{rarityLabel(achievement.rarity)}</span>
          </div>
          <h2 id={titleId} className="gwt-unlock__title" aria-label={achievement.title}>
            {achievement.title.split(' ').map((word, w, words) => {
              const offset = words.slice(0, w).join(' ').length;
              return (
                <span key={w} className="gwt-word" aria-hidden="true">
                  {[...word].map((ch, i) => <span key={i} style={{ '--i': offset + i }}>{ch}</span>)}
                </span>
              );
            })}
          </h2>
          <p className="gwt-unlock__name gwt-step-title">{achievement.name}</p>
          <div className="gwt-unlock__count gwt-step-count" aria-label={`${achievement.threshold} day streak`}>
            <Flame size={26} aria-hidden="true" />
            <strong><Counter value={achievement.threshold} delay={tl.count} duration={tl.countFor} /></strong>
            <span aria-hidden="true">day streak</span>
          </div>
          <p className="gwt-unlock__message gwt-step-message">{achievement.message}</p>
          {achievement.alsoUnlocked > 0 && (
            <p className="gwt-unlock__more gwt-step-message">
              +{achievement.alsoUnlocked} more {achievement.alsoUnlocked === 1 ? 'trophy' : 'trophies'} added to your collection
            </p>
          )}
          <div className="gwt-unlock__actions gwt-step-message">
            <button type="button" className="gwt-btn gwt-btn--primary" onClick={onClose}>Keep going</button>
            {onViewCollection && <button type="button" className="gwt-btn" onClick={onViewCollection}>View collection</button>}
          </div>
        </div>
      </div>
      <LottiePlayer name={fx.celebration} loop={false} delay={tl.finale} className="gwt-finale" />
    </TrophyDialog>
  );
}
