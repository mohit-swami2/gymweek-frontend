import { SkeletonBlock, SkeletonChart, SkeletonHero, SkeletonRows, SkeletonShell, SkeletonStats } from '../../common/components/Skeleton.jsx';

export function AdminDashboardSkeleton() {
  return (
    <div className="gw-sk-page" role="status" aria-label="Loading admin overview" aria-busy="true">
      <SkeletonHero />
      <SkeletonStats count={8} columns={4} />
      <div className="gw-sk-grid">
        <SkeletonChart />
        <SkeletonChart />
      </div>
      <SkeletonRows count={4} card />
    </div>
  );
}

export function AdminTableSkeleton({ rows = 8 }) {
  return (
    <div className="gw-sk-table" role="status" aria-label="Loading records" aria-busy="true">
      <div className="gw-sk-table-row gw-sk-table-row--head">
        <SkeletonBlock width="35%" height={12} />
        <SkeletonBlock width="55%" height={12} />
        <SkeletonBlock width="50%" height={12} />
        <SkeletonBlock width={56} height={12} />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div className="gw-sk-table-row" key={i}>
          <div className="gw-sk-row">
            <SkeletonBlock className="gw-sk-row-icon" width={36} height={36} radius={999} />
            <div className="gw-sk-stack gw-sk-grow">
              <SkeletonBlock width={i % 2 ? '60%' : '75%'} height={14} />
              <SkeletonBlock width="90%" height={11} />
            </div>
          </div>
          <SkeletonBlock width="70%" height={14} />
          <SkeletonBlock width="65%" height={24} radius={999} />
          <SkeletonBlock width={56} height={32} radius={10} />
        </div>
      ))}
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <SkeletonShell admin>
      <AdminDashboardSkeleton />
    </SkeletonShell>
  );
}
