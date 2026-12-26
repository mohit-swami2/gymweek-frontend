import { SkeletonBlock, SkeletonHero, SkeletonRows } from '../../common/components/Skeleton.jsx';

export function WorkoutLogSkeleton() {
  return (
    <div className="gw-sk-page" role="status" aria-label="Loading workout" aria-busy="true">
      <SkeletonHero />
      <div className="gw-sk-between gw-sk-workout-toolbar">
        <div className="gw-sk-actions" style={{ marginTop: 0 }}>
          <SkeletonBlock width={140} height={40} radius={999} />
          <SkeletonBlock width={140} height={40} radius={999} />
        </div>
        <SkeletonBlock width={160} height={40} radius={999} />
      </div>
      <div className="gw-sk-grid gw-sk-grid--dashboard">
        <div className="gw-sk-stack" style={{ gap: 16 }}>
          {Array.from({ length: 3 }, (_, i) => (
            <div className="gw-sk-card" key={i}>
              <SkeletonRows count={1} />
              <SkeletonBlock height={44} radius={12} />
            </div>
          ))}
        </div>
        <div className="gw-sk-card">
          <SkeletonBlock width="60%" height={24} />
          <SkeletonBlock height={12} />
          <SkeletonBlock width="80%" height={12} />
          <SkeletonBlock height={90} radius={12} />
          <SkeletonBlock height={44} radius={999} />
        </div>
      </div>
    </div>
  );
}
