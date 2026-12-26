import { useId } from 'react';

export function FitnessArtwork({ className = '' }) {
  const id = useId().replace(/:/g, '');
  const ref = (name) => `url(#${id}-${name})`;

  return (
    <div className={`fitness-artwork ${className}`} aria-hidden="true">
      <svg viewBox="0 0 480 400" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#62665c" />
            <stop offset=".18" stopColor="#343832" />
            <stop offset=".48" stopColor="#111310" />
            <stop offset=".8" stopColor="#292d25" />
            <stop offset="1" stopColor="#080a07" />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#3b4034" />
            <stop offset=".5" stopColor="#171a14" />
            <stop offset="1" stopColor="#090b08" />
          </linearGradient>
          <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#f4f5e9" />
            <stop offset=".3" stopColor="#a6aa9b" />
            <stop offset=".52" stopColor="#55594d" />
            <stop offset=".75" stopColor="#d5d8c8" />
            <stop offset="1" stopColor="#777c6b" />
          </linearGradient>
          <radialGradient id={`${id}-shadow`}>
            <stop stopColor="#10150a" stopOpacity=".45" />
            <stop offset="1" stopColor="#10150a" stopOpacity="0" />
          </radialGradient>
          <path id={`${id}-circle`} d="M240,48a152,152 0 1,1 0,304a152,152 0 1,1 0,-304" />
        </defs>

        <circle cx="240" cy="200" r="178" stroke="currentColor" strokeOpacity=".13" />
        <circle cx="240" cy="200" r="132" fill="currentColor" fillOpacity=".055" stroke="currentColor" strokeOpacity=".16" />
        <g className="fitness-artwork__orbit">
          <circle cx="240" cy="200" r="155" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" strokeDasharray="80 24 8 24" />
          <circle cx="240" cy="45" r="7" fill="currentColor" />
          <circle cx="395" cy="200" r="4" fill="currentColor" />
        </g>
        <ellipse cx="240" cy="200" rx="218" ry="91" transform="rotate(-32 240 200)" stroke="currentColor" strokeOpacity=".3" strokeDasharray="3 7" />
        <ellipse cx="248" cy="337" rx="143" ry="25" fill={ref('shadow')} />

        <g className="fitness-artwork__weight">
          <g transform="translate(240 195) rotate(-28) translate(-240 -195)">
            <rect x="65" y="181" width="350" height="30" rx="12" fill={ref('bar')} />
            <path d="M190 184v24m10-24v24m10-24v24m10-24v24m10-24v24m10-24v24m10-24v24m10-24v24m10-24v24m10-24v24m10-24v24" stroke="#45483e" strokeWidth="3" opacity=".65" />

            {[0, 1].map((side) => (
              <g key={side} transform={side ? 'translate(480 0) scale(-1 1)' : undefined}>
                <rect x="62" y="174" width="25" height="44" rx="8" fill={ref('metal')} />
                <rect x="81" y="126" width="40" height="140" rx="17" fill={ref('metal')} />
                <ellipse cx="117" cy="196" rx="15" ry="70" fill={ref('face')} stroke="#777d6b" strokeOpacity=".5" />
                <rect x="124" y="99" width="54" height="194" rx="22" fill={ref('metal')} />
                <ellipse cx="171" cy="196" rx="22" ry="97" fill={ref('face')} stroke="#777d6b" strokeOpacity=".65" strokeWidth="1.5" />
                <ellipse cx="171" cy="196" rx="15" ry="80" stroke="#c8ff00" strokeOpacity=".8" strokeWidth="3" />
                <ellipse cx="171" cy="196" rx="9" ry="57" stroke="#fff" strokeOpacity=".12" />
                <path d="M139 111h19" stroke="#fff" strokeOpacity=".3" strokeWidth="4" strokeLinecap="round" />
                <rect x="190" y="174" width="13" height="44" rx="5" fill={ref('bar')} />
              </g>
            ))}
          </g>
        </g>

        <g className="fitness-artwork__spark" fill="currentColor">
          <path d="M405 65l7 20 20 7-20 7-7 20-7-20-20-7 20-7z" />
          <path d="M65 285l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" />
          <circle cx="80" cy="105" r="6" />
          <circle cx="420" cy="290" r="4" />
        </g>
      </svg>
    </div>
  );
}
