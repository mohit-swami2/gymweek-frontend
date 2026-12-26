import './skeleton.css';

const repeat = (count) => Array.from({ length: count }, (_, i) => i);

export function SkeletonBlock({ width = '100%', height = 14, radius, className = '', style }) {
  return (
    <span
      aria-hidden="true"
      className={`gw-sk-block ${className}`.trim()}
      style={{ width, height, ...(radius !== undefined ? { borderRadius: radius } : {}), ...style }}
    />
  );
}

export function SkeletonHero() {
  return (
    <div className="gw-sk-card gw-sk-hero">
      <div className="gw-sk-stack">
        <SkeletonBlock width={130} height={12} />
        <SkeletonBlock width="55%" height={44} className="gw-sk-hero-title" />
        <SkeletonBlock width="75%" height={14} />
        <div className="gw-sk-actions">
          <SkeletonBlock width={132} height={40} radius={999} />
          <SkeletonBlock width={116} height={40} radius={999} />
        </div>
      </div>
      <SkeletonBlock className="gw-sk-hero-art" width={112} height={112} radius={28} />
    </div>
  );
}

export function SkeletonStats({ count = 4, columns = count, className = '' }) {
  return (
    <div className={`gw-sk-stats ${className}`.trim()} style={{ '--gw-sk-columns': columns }}>
      {repeat(count).map((i) => (
        <div className="gw-sk-card gw-sk-stat" key={i}>
          <div className="gw-sk-stack gw-sk-grow">
            <SkeletonBlock width="65%" height={12} />
            <SkeletonBlock width="42%" height={30} />
            <SkeletonBlock width="80%" height={10} />
          </div>
          <SkeletonBlock className="gw-sk-stat-icon" width={40} height={40} radius={999} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 4, card = false }) {
  return (
    <div className={`gw-sk-rows${card ? ' gw-sk-card' : ''}`} aria-hidden="true">
      {repeat(count).map((i) => (
        <div className="gw-sk-row" key={i}>
          <SkeletonBlock className="gw-sk-row-icon" width={38} height={38} radius={10} />
          <div className="gw-sk-stack gw-sk-grow">
            <SkeletonBlock width={i % 2 ? '48%' : '64%'} height={14} />
            <SkeletonBlock width={i % 2 ? '72%' : '38%'} height={11} />
          </div>
          <SkeletonBlock className="gw-sk-row-end" width={64} height={24} radius={8} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="gw-sk-card gw-sk-stack gw-sk-section">
      <SkeletonBlock width="38%" height={22} />
      <SkeletonBlock width="25%" height={12} />
      <div className="gw-sk-chart" aria-hidden="true">
        {[38, 58, 46, 72, 54, 84, 66, 92, 62, 78].map((height, i) => (
          <SkeletonBlock key={i} height={`${height}%`} radius={6} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonChartBars() {
  return (
    <div className="gw-sk-chart gw-sk-progress-chart" role="status" aria-label="Loading chart" aria-busy="true">
      {[38, 58, 46, 72, 54, 84, 66, 92, 62, 78].map((height, i) => (
        <SkeletonBlock key={i} height={`${height}%`} radius={6} />
      ))}
    </div>
  );
}

export function SkeletonFields({ count = 4 }) {
  return (
    <div className="gw-sk-card gw-sk-stack gw-sk-section">
      <SkeletonBlock width="35%" height={24} />
      <div className="gw-sk-fields">
        {repeat(count).map((i) => (
          <div className="gw-sk-stack" key={i}>
            <SkeletonBlock width="30%" height={12} />
            <SkeletonBlock height={44} radius={12} />
          </div>
        ))}
      </div>
      <SkeletonBlock width={140} height={42} radius={999} style={{ marginLeft: 'auto' }} />
    </div>
  );
}

export function SkeletonShell({ children, admin = false }) {
  return (
    <div className="gw-sk-shell" role="status" aria-label={admin ? 'Loading admin panel' : 'Loading GymWeek'} aria-busy="true">
      <aside className="gw-sk-sidebar">
        <div className="gw-sk-row gw-sk-brand">
          <SkeletonBlock width={36} height={36} radius={10} />
          <SkeletonBlock width={110} height={22} />
        </div>
        <div className="gw-sk-nav">
          {repeat(6).map((i) => <SkeletonBlock key={i} height={42} radius={12} />)}
        </div>
      </aside>
      <main className="gw-sk-main">{children}</main>
    </div>
  );
}
