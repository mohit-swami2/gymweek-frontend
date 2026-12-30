import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { TrophyArt } from './TrophyArt.jsx';
import { prefersReducedMotion } from './animationLoader.js';
import './trophyVideo.css';

// Each clip is its own file and is fetched only when played.
const files = import.meta.glob('./videos/*.mp4', { query: '?url', import: 'default', eager: true });
const cache = new Map();

export const hasVideo = (key) => Boolean(files[`./videos/${key}.mp4`]);

// Played from memory because some static hosts ignore the range requests Safari needs.
const loadVideo = (key) => {
  if (!cache.has(key)) {
    const pending = fetch(files[`./videos/${key}.mp4`]).then((res) => {
      if (!res.ok) throw new Error(`Video ${key} failed to load`);
      return res.arrayBuffer();
    }).then((buf) => URL.createObjectURL(new Blob([buf], { type: 'video/mp4' })));
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return cache.get(key);
};

/**
 * Plays a trophy's unlock clip. Mount with `key={artwork}` when switching trophies.
 * `active` starts playback; `paused` holds it while off screen.
 */
export function TrophyVideo({ artwork, name, active = true, paused = false, tag, fallback, onEnded }) {
  const ref = useRef(null);
  const bar = useRef(null);
  const [wanted, setWanted] = useState(() => active && !prefersReducedMotion());
  const [src, setSrc] = useState(null);
  const [state, setState] = useState(wanted ? 'loading' : 'idle'); // idle | loading | playing | paused | ended | error
  const [held, setHeld] = useState(false);
  const ended = useRef(onEnded);
  ended.current = onEnded;

  useEffect(() => { if (active && !prefersReducedMotion()) setWanted(true); }, [active]);

  useEffect(() => {
    if (!hasVideo(artwork)) { setState('error'); return undefined; }
    if (!wanted) return undefined;
    let cancelled = false;
    setState('loading');
    loadVideo(artwork).then((url) => { if (!cancelled) setSrc(url); }, () => { if (!cancelled) setState('error'); });
    return () => { cancelled = true; };
  }, [artwork, wanted]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src || v.ended) return;
    if (paused || held) { v.pause(); return; }
    v.muted = true;
    const p = v.play();
    if (p) p.catch((err) => { if (err?.name === 'NotAllowedError') setHeld(true); });
  }, [src, paused, held]);

  useEffect(() => {
    if (state !== 'playing') return undefined;
    let frame;
    const tick = () => {
      const v = ref.current;
      if (v && bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [state]);

  const toggle = useCallback(() => {
    const v = ref.current;
    if (!wanted) { setWanted(true); return; }
    if (!v || !src) return;
    if (v.ended || state === 'ended') {
      v.currentTime = 0;
      setHeld(false);
      setState('playing');
      v.play()?.catch(() => setHeld(true));
      return;
    }
    if (v.paused) {
      setHeld(false);
      v.play()?.catch(() => setHeld(true));
    } else setHeld(true);
  }, [wanted, src, state]);

  const showVideo = src && state !== 'loading' && state !== 'error' && state !== 'idle';
  const Icon = state === 'ended' ? RotateCcw : state === 'playing' ? Pause : Play;
  const label = state === 'ended' ? 'Replay' : state === 'playing' ? 'Pause' : 'Play';

  return (
    <div className={`gwv-video gwv-video--${state}${showVideo ? ' is-live' : ''}`}>
      {!showVideo && <div className="gwv-video__poster">{fallback || <TrophyArt artwork={artwork} />}</div>}
      {src && state !== 'error' && (
        <video
          ref={ref}
          src={src}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-label={`${name} unlock animation`}
          onClick={toggle}
          onPlaying={() => setState('playing')}
          onPause={(e) => { if (!e.currentTarget.ended) setState('paused'); }}
          onEnded={() => {
            if (bar.current) bar.current.style.transform = 'scaleX(1)';
            setState('ended');
            ended.current?.();
          }}
          onError={() => setState('error')}
        />
      )}
      {tag && <span className="gwv-video__tag">{tag}</span>}
      {state === 'loading' && <span className="gwv-video__spinner" role="status" aria-label="Loading video" />}
      {state !== 'error' && state !== 'loading' && (
        <button type="button" className="gwv-video__btn" onClick={toggle} aria-label={`${label} ${name} unlock video`}>
          <Icon size={16} fill={Icon === RotateCcw ? 'none' : 'currentColor'} />
          {state !== 'playing' && <span>{label}</span>}
        </button>
      )}
      {showVideo && <span className="gwv-video__bar" aria-hidden="true"><i ref={bar} style={{ transform: `scaleX(${state === 'ended' ? 1 : 0})` }} /></span>}
    </div>
  );
}
