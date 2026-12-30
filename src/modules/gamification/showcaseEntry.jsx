/** Lightweight entry for the public website. The showcase loads as visitors scroll near it. */
import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error) { console.warn('Trophy showcase unavailable:', error?.message); }

  render() { return this.state.failed ? null : this.props.children; }
}

const Showcase = lazy(() => import('./TrophyShowcase.jsx'));
const placeholder = <div style={{ minHeight: 640 }} aria-hidden="true" />;

export function TrophyShowcaseSection() {
  const ref = useRef(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (near || !ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '600px 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);

  return (
    <Boundary>
      <section id="trophies" className="uw-section" ref={ref} aria-label="Streak trophies">
        {near ? <Suspense fallback={placeholder}><Showcase /></Suspense> : placeholder}
      </section>
    </Boundary>
  );
}
