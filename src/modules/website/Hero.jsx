import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame, Play, TrendingUp } from 'lucide-react';
import { FitnessArtwork } from '../../common/components/FitnessArtwork.jsx';

const DEFAULT_STATS = [
  { label: 'Active Users', value: '50K+' },
  { label: 'Exercises in Library', value: '211+' },
  { label: 'Rating', value: '4.9 ★' },
];

export function Hero({ section }) {
  const content = section?.content || {};
  const stats = content.stats?.length ? content.stats : DEFAULT_STATS;
  const title = section?.title || 'Make every\nweek count.';
  const lines = String(title).trim().toLowerCase() === 'make every week count.'
    ? [String(title).trim().slice(0, 10), String(title).trim().slice(11)]
    : String(title).split(/\n|<br\s*\/?>/i);

  return (
    <section className="uw-hero">
      <div className="uw-hero__grid">
        <div className="uw-hero__copy">
          <div className="uw-hero__badge">
            <i />
            {content.badge || '#1 FITNESS TRACKING PLATFORM'}
          </div>
          <h1 className={String(title).length > 40 ? 'uw-hero__title--long' : undefined}>
            {lines.map((line, i) => <span key={i}>{line}</span>)}
          </h1>
          <p>
            {section?.subtitle || (
              <>Train smarter. Track harder. Crush every rep.<br />Your workouts, progress, and daily habits — all in one place.</>
            )}
          </p>
          <div className="uw-actions uw-hero__actions">
            <Link to="/auth/register" className="uw-btn uw-btn--dark">
              <Play size={16} />
              {content.ctaPrimary || 'Sign up'}
            </Link>
            <Link to="/auth/login" className="uw-btn uw-btn--light">
              <ArrowUpRight size={16} />
              {content.ctaSecondary || 'Login'}
            </Link>
          </div>
        </div>
        <div className="uw-hero__visual">
          <FitnessArtwork className="uw-hero__art" />
          <div className="uw-float uw-float--one">
            <span className="uw-icon" style={{ '--c': '#ffab66' }}><Flame size={23} /></span>
            <div>
              <b>{content.dashboardRight?.value || '42 days'}</b>
              <small>
                {content.dashboardRight
                  ? [content.dashboardRight.title || 'Streak', content.dashboardRight.delta || '+5 PRs'].join(' · ')
                  : 'Consistency looks good'}
              </small>
            </div>
          </div>
          <div className="uw-float uw-float--two">
            <span className="uw-icon"><TrendingUp size={23} /></span>
            <div>
              <b>{content.dashboardLeft?.value || '8,420 kg'}</b>
              <small>
                {content.dashboardLeft
                  ? [content.dashboardLeft.title || 'Volume', content.dashboardLeft.delta || '+12.4%'].join(' · ')
                  : 'Weekly volume · +12.4%'}
              </small>
            </div>
          </div>
        </div>
      </div>
      <div className="uw-hero__stats" style={{ '--stat-count': stats.length }}>
        {stats.map((s, i) => (
          <div key={`${s.label}-${i}`}>
            <b>{s.value}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
