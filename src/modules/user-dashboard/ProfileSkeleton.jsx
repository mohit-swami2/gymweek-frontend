import { SkeletonFields, SkeletonHero, SkeletonRows, SkeletonStats } from '../../common/components/Skeleton.jsx';

export function ProfileSkeleton() {
  return (
    <div className="gw-sk-page gw-sk-profile" role="status" aria-label="Loading profile" aria-busy="true">
      <SkeletonHero />
      <SkeletonStats count={3} />
      <div className="gw-sk-grid gw-sk-grid--profile">
        <SkeletonFields count={6} />
        <SkeletonRows count={4} card />
      </div>
    </div>
  );
}
