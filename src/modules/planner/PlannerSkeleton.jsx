import { SkeletonBlock, SkeletonHero, SkeletonRows } from '../../common/components/Skeleton.jsx';

export function PlannerSkeleton() {
  return (
    <div className="gw-sk-page" role="status" aria-label="Loading weekly planner" aria-busy="true">
      <SkeletonHero />
      <div className="gw-sk-card">
        <SkeletonBlock width={200} height={24} />
        <SkeletonRows count={3} />
      </div>
      <SkeletonBlock width={240} height={28} />
      <div className="gw-sk-grid gw-sk-grid--three">
        {Array.from({ length: 3 }, (_, i) => (
          <div className="gw-sk-card" key={i}>
            <SkeletonBlock width={40} height={40} radius={12} />
            <SkeletonBlock width="70%" height={26} />
            <SkeletonBlock width="100%" height={12} />
            <SkeletonBlock width="80%" height={12} />
            <SkeletonBlock height={40} radius={999} style={{ marginTop: 8 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
