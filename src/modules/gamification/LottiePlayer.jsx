import { useEffect, useRef, useState } from 'react';
import { loadAnimation, loadPlayer, prefersReducedMotion } from './animationLoader.js';

/** Plays one Lottie file. Shows `fallback` until it is ready or if it fails. */
export function LottiePlayer({ name, loop = true, delay = 0, fallback = null, className = '' }) {
  const ref = useRef(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (prefersReducedMotion()) { setState('off'); return undefined; }
    let cancelled = false;
    let instance;
    let timer;
    setState('loading');
    const started = performance.now();
    const onVisibility = () => {
      if (!instance || !loop) return;
      if (document.hidden) instance.pause(); else instance.play();
    };

    Promise.all([loadPlayer(), loadAnimation(name)]).then(([lottie, animationData]) => {
      if (cancelled || !ref.current) return;
      instance = lottie.loadAnimation({
        container: ref.current, renderer: 'svg', loop, autoplay: false, animationData,
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: false },
      });
      if (!loop) instance.addEventListener('complete', () => { if (!cancelled) setState('done'); });
      timer = setTimeout(() => {
        if (cancelled) return;
        setState('ready');
        instance.play();
      }, Math.max(0, delay - (performance.now() - started)));
      document.addEventListener('visibilitychange', onVisibility);
    }).catch(() => { if (!cancelled) setState('off'); });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      instance?.destroy();
      instance = null;
    };
  }, [name, loop, delay]);

  if (state === 'done') return null;
  return (
    <div className={`gwt-lottie gwt-lottie--${state} ${className}`} aria-hidden="true">
      {state !== 'ready' && fallback}
      <div ref={ref} className="gwt-lottie__stage" />
    </div>
  );
}
