import { useInView } from './hooks/useInView.js';

/** Subtle entrance animation; content remains mounted. */
export function RevealSection({ children, className = '', delay = 0 }) {
  const { ref, inView } = useInView({ rootMargin: '0px', once: true });

  return (
    <div
      ref={ref}
      className={`uw-reveal${inView ? ' uw-reveal--visible' : ''} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
