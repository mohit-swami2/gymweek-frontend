import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, Flame, Play } from 'lucide-react';
import { TrophyArt, themeVars } from './TrophyArt.jsx';
import { TrophyVideo } from './TrophyVideo.jsx';
import { TROPHY_CATALOG } from './trophyCatalog.js';
import { getDesign } from './trophyDesigns.js';
import { rarityLabel } from './effects.js';
import { prefersReducedMotion } from './animationLoader.js';
import './trophyShowcase.css';

const ITEMS = TROPHY_CATALOG.map((t) => ({ ...t, design: getDesign(t.key, t.rarity) }));
const START = Math.max(0, ITEMS.findIndex((t) => t.key === 'golden-flame'));

export default function TrophyShowcase() {
  const [index, setIndex] = useState(START);
  const [run, setRun] = useState(0);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const stage = useRef(null);
  const track = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    }, { threshold: 0.35 });
    io.observe(stage.current);
    return () => io.disconnect();
  }, []);

  // Keep the selected trophy centred when the track scrolls sideways.
  useEffect(() => {
    const el = track.current;
    const item = el?.children[index];
    if (!item || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [index]);

  const select = (i, fromTrack = false) => {
    const next = (i + ITEMS.length) % ITEMS.length;
    setIndex(next);
    setRun((r) => r + 1);
    setSeen(true);
    if (fromTrack && !visible) stage.current?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const t = ITEMS[index];
  const first = ITEMS[0].threshold;
  const last = ITEMS[ITEMS.length - 1].threshold;

  return (
    <div className="gws" style={themeVars(t.design)}>
      <div className="uw-section-head">
        <div>
          <div className="uw-kicker">Streak trophies</div>
          <h2>Earn your <span className="uw-lime">trophy hall</span></h2>
        </div>
        <p>{ITEMS.length} trophies from a {first} day streak to a full year. Pick one to watch it unlock.</p>
      </div>

      <div className="gws__hall">
        <div className="gws__main">
          <div className="gws__stage" ref={stage}>
            <TrophyVideo key={`${t.key}-${run}`} artwork={t.design.key} name={t.name} active={seen} paused={!visible} />
          </div>
          <div className="gws__copy">
            <div className="gws__info" key={t.key} aria-live={run ? 'polite' : 'off'}>
              <div className="gws__meta">
                <span className="gws__rarity">{rarityLabel(t.rarity)}</span>
                <span>Level {index + 1} of {ITEMS.length}</span>
              </div>
              <div className="gws__title" role="heading" aria-level={3}>{t.title}</div>
              <div className="gws__name">{t.name}</div>
              <div className="gws__desc">{t.description}</div>
              <div className="gws__count">
                <Flame size={28} aria-hidden="true" />
                <strong>{t.threshold}</strong>
                <span>day streak<br />to unlock</span>
              </div>
            </div>
            <div className="gws__steps" aria-hidden="true">
              {ITEMS.map((item, i) => <i key={item.key} className={i <= index ? 'on' : ''} style={{ '--c': item.design.color }} />)}
            </div>
            <div className="gws__actions">
              <Link to="/auth/register" className="uw-btn uw-btn--primary gws__cta">Start your streak <ArrowUpRight size={17} /></Link>
              <div className="gws__nav">
                <button type="button" onClick={() => select(index - 1)} aria-label="Previous trophy"><ChevronLeft size={20} /></button>
                <button type="button" onClick={() => select(index + 1)} aria-label="Next trophy"><ChevronRight size={20} /></button>
              </div>
            </div>
          </div>
        </div>

        <div className="gws__track-head">
          <span>Your path from {first} to {last} days</span>
          <span className="gws__hint"><Play size={11} fill="currentColor" aria-hidden="true" /> Tap a trophy to play</span>
        </div>
        <div className="gws__track" ref={track} role="group" aria-label="Choose a trophy">
          {ITEMS.map((item, i) => (
            <button
              key={item.key}
              type="button"
              className={`gws__item${i === index ? ' is-active' : ''}${i < index ? ' is-past' : ''}`}
              style={themeVars(item.design)}
              aria-pressed={i === index}
              aria-label={`${item.name}, ${item.threshold} day streak. Play unlock video`}
              onClick={() => select(i, true)}
            >
              <span className="gws__art"><TrophyArt artwork={item.design.key} /></span>
              <span className="gws__dot" aria-hidden="true" />
              <b>{item.threshold}<small> d</small></b>
              <span className="gws__label">{item.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
