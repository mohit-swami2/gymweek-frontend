import { SkeletonBlock as Block } from '../../common/components/Skeleton.jsx';

const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

export function TrophySkeleton() {
  return (
    <div className="gwt-page" role="status" aria-label="Loading trophies" aria-busy="true">
      <div className="gwt-hall gwt-sk" aria-hidden="true">
        <div className="gwt-hero">
          <div className="gwt-sk__copy">
            <Block width={120} height={12} />
            <Block width="70%" height={48} radius={12} />
            <div className="gwt-sk__row">
              <Block width={72} height={52} radius={16} />
              <div><Block width={100} height={10} /><Block width={160} height={22} /></div>
            </div>
            <Block width="min(560px, 100%)" height={12} radius={99} />
            <Block width={90} height={10} />
          </div>
          <div className="gwt-hero__art"><Block width="70%" height="85%" className="gwt-sk__cup" radius={0} /></div>
        </div>
        <div className="gwt-stats">
          {times(4, (i) => (
            <div className="gwt-stat" key={i}>
              <Block width={22} height={22} radius={7} />
              <div><Block width="70%" height={10} /><Block width="35%" height={34} /><Block width="55%" height={10} /></div>
            </div>
          ))}
        </div>
        <div className="gwt-toolbar">
          <Block width={140} height={28} />
          <Block width={230} height={46} radius={999} />
        </div>
        <div className="gwt-grid">
          {times(10, (i) => (
            <div className="gwt-card" key={i}>
              <Block width={70} height={22} radius={999} />
              <div className="gwt-card__art"><Block width="55%" height="90%" className="gwt-sk__cup" radius={0} /></div>
              <Block width="70%" height={24} />
              <Block width="50%" height={12} />
              <Block width="80%" height={10} radius={99} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
