import { memo, useId } from 'react';
import { getDesign } from './trophyDesigns.js';

export const themeVars = (design) => ({ '--gwt-color': design.color, '--gwt-glow': design.glow });

export const TrophyArt = memo(function TrophyArt({ artwork, rarity, locked = false, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const design = getDesign(artwork, rarity);
  return (
    <svg className={`gwt-art${locked ? ' gwt-art--locked' : ''} ${className}`} viewBox="0 0 240 280" aria-hidden="true" focusable="false">
      {!locked && (
        <defs>
          {design.shapes.map((s, i) => Array.isArray(s.fill) && (
            <linearGradient key={i} id={`${uid}-${i}`} x1="0" y1="0" x2={s.dir === 'v' ? '0' : '1'} y2={s.dir === 'v' ? '1' : '0'}>
              {s.fill.map((c, k) => <stop key={k} offset={k / (s.fill.length - 1)} stopColor={c} />)}
            </linearGradient>
          ))}
        </defs>
      )}
      {design.shapes.map((s, i) => {
        if (locked && (s.op ?? 1) < 0.7) return null;
        return (
          <path
            key={i}
            d={s.d}
            fill={locked ? (s.fill ? '#2a2e3a' : 'none') : Array.isArray(s.fill) ? `url(#${uid}-${i})` : s.fill || 'none'}
            stroke={locked ? '#3d4354' : s.stroke}
            strokeWidth={locked ? 1.5 : s.w}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={locked ? undefined : s.op}
          />
        );
      })}
    </svg>
  );
});
