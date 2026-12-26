import { SkeletonBlock, SkeletonChart, SkeletonRows, SkeletonStats } from '../../common/components/Skeleton.jsx';

export function DashboardSkeleton() {
  return (
    <div className="gw-sk-page" role="status" aria-label="Loading dashboard" aria-busy="true">
      <div className="gw-sk-between">
        <div className="gw-sk-stack gw-sk-grow">
          <SkeletonBlock width={260} height={36} />
          <SkeletonBlock width={340} height={14} />
        </div>
        <div className="gw-sk-actions">
          <SkeletonBlock width={90} height={40} radius={999} />
          <SkeletonBlock width={100} height={40} radius={999} />
        </div>
      </div>

      <div className="gw-sk-grid gw-sk-grid--dashboard">
        <div className="gw-sk-card gw-sk-hero">
          <div className="gw-sk-stack">
            <SkeletonBlock width={120} height={12} />
            <SkeletonBlock width="75%" height={48} />
            <SkeletonBlock width="90%" height={14} />
            <SkeletonBlock width="55%" height={14} />
            <div className="gw-sk-actions">
              <SkeletonBlock width={140} height={44} radius={999} />
              <SkeletonBlock width={140} height={44} radius={999} />
            </div>
          </div>
        </div>
        <div className="gw-sk-card gw-sk-section">
          <SkeletonBlock width="45%" height={14} />
          <SkeletonBlock width="35%" height={64} />
          <SkeletonBlock width="80%" height={14} />
          <SkeletonBlock height={10} radius={999} />
          <SkeletonBlock width="50%" height={16} />
        </div>
      </div>

      <SkeletonStats count={3} />

      <div className="gw-sk-card">
        <div className="gw-sk-between">
          <SkeletonBlock width={180} height={24} />
          <SkeletonBlock width={100} height={16} />
        </div>
        <div className="gw-sk-week">
          {Array.from({ length: 7 }, (_, i) => <SkeletonBlock key={i} height={76} radius={14} />)}
        </div>
      </div>

      <SkeletonRows count={3} card />
      <div className="gw-sk-grid">
        <SkeletonChart />
        <SkeletonRows count={4} card />
      </div>
    </div>
  );
}
