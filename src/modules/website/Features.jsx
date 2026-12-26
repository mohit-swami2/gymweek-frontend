import { useId } from 'react';
import { Activity, CalendarDays, ChartNoAxesColumn, Check, Dumbbell, Flame, Moon } from 'lucide-react';

const DEFAULT_FEATURES = [
  {
    icon: CalendarDays,
    title: 'Weekly Planner',
    desc: 'Build and block your training week in seconds.',
    badge: '01 / PLAN',
  },
  {
    icon: Flame,
    title: 'Workout Logger',
    desc: 'Log sets, reps, and tempo in real time.',
    badge: '02 / TRAIN',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Progress Analytics',
    desc: 'See volume, intensity and PRs at a glance.',
    badge: '03 / PROGRESS',
  },
];

function mapCmsFeatures(section) {
  const items = section?.content?.items;
  if (!items?.length) return DEFAULT_FEATURES;
  return items.slice(0, 3).map((item, i) => ({
    icon: DEFAULT_FEATURES[i].icon,
    title: item.title || DEFAULT_FEATURES[i].title,
    desc: item.description || item.desc || DEFAULT_FEATURES[i].desc,
    badge: item.badge || DEFAULT_FEATURES[i].badge,
  }));
}

function FeatureVisual({ index, label, delta }) {
  const gradient = useId().replace(/:/g, '');

  if (index === 0) {
    const days = [
      { title: 'Push day', desc: 'Chest · Shoulders · Triceps', day: 'MON', icon: Dumbbell, color: '#c8ff00' },
      { title: 'Pull day', desc: 'Back · Biceps', day: 'TUE', icon: Activity, color: '#b69cff' },
      { title: 'Recovery', desc: 'Rest and recharge', day: 'WED', icon: Moon, color: '#65c8ff' },
    ];
    return (
      <div className="uw-feature__visual uw-rows" aria-hidden="true">
        {days.map(({ title, desc, day, icon: Icon, color }) => (
          <div className="uw-row" key={day}>
            <span className="uw-icon" style={{ '--c': color }}><Icon size={19} /></span>
            <div className="uw-row__text"><b>{title}</b><small>{desc}</small></div>
            <span className="uw-tag" style={{ '--c': color }}>{day}</span>
          </div>
        ))}
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="uw-feature__visual" aria-hidden="true">
        <div className="uw-logger">
          <div className="uw-between uw-logger__head">
            <b>Bench Press</b><span className="uw-tag">3 / 4 sets</span>
          </div>
          <div className="uw-rows">
            {[1, 2, 3].map((set) => (
              <div className="uw-between" key={set}>
                <span>Set {set}</span><b>60 kg × 10</b>
                <span className="uw-check"><Check size={15} /></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const d = 'M0 150 C50 150 50 120 100 120 S150 135 200 135 S250 85 300 85 S350 100 400 100 S450 55 500 55 S550 25 600 25';
  return (
    <div className="uw-feature__visual">
      <div className="uw-between uw-chart__head">
        <span className="uw-chart__value">{delta}</span>
        <small>{label}</small>
      </div>
      <svg className="uw-chart" viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#b69cff" stopOpacity=".4" />
            <stop offset="1" stopColor="#b69cff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 65, 110, 155, 185].map((y) => (
          <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#ffffff12" strokeDasharray="4 5" />
        ))}
        <path d={`${d} L600 190 L0 190Z`} fill={`url(#${gradient})`} />
        <path d={d} fill="none" stroke="#b69cff" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="uw-between uw-chart__axis" aria-hidden="true">
        {['Mon', 'Wed', 'Fri', 'Sun'].map((day) => <small key={day}>{day}</small>)}
      </div>
    </div>
  );
}

export function Features({ section }) {
  const features = mapCmsFeatures(section);
  const content = section?.content || {};

  return (
    <section id="features" className="uw-section">
      <div className="uw-section-head">
        <div>
          <div className="uw-kicker">Your training toolkit</div>
          <h2>
            {section?.title ? (
              <>
                {section.title}
                {content.titleHighlight && <> <span className="uw-lime">{content.titleHighlight}</span></>}
              </>
            ) : (
              <>Built for <span className="uw-lime">Serious Lifters</span></>
            )}
          </h2>
        </div>
        <p>{section?.subtitle || 'Everything you need to plan, log, and dominate every session.'}</p>
      </div>
      <div className="uw-grid3">
        {features.map((f, i) => (
          <article key={`${f.title}-${i}`} className={`uw-card uw-feature uw-feature--${i + 1}`}>
            <div className="uw-between">
              <span className="uw-icon"><f.icon size={22} /></span>
              <span className="uw-tag">{f.badge}</span>
            </div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
            <FeatureVisual
              index={i}
              label={content.chartFootLabel || 'Last 7 days'}
              delta={content.chartFootDelta || '+18.2%'}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
