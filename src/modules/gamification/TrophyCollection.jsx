import { Suspense, lazy, useCallback, useEffect, useId, useState } from 'react';
import { Award, CalendarCheck, Crown, Flame, Lock, Play, RotateCcw, Target, Trophy } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { cachedCollection, fetchCollection } from './gamificationApi.js';
import { TrophyArt, themeVars } from './TrophyArt.jsx';
import { TrophyDialog } from './TrophyDialog.jsx';
import { LottiePlayer } from './LottiePlayer.jsx';
import { hasAnimation } from './animationLoader.js';
import { getDesign } from './trophyDesigns.js';
import { days, formatDate, rarityLabel } from './effects.js';
import { TrophySkeleton } from './TrophySkeleton.jsx';
import { TrophyVideo } from './TrophyVideo.jsx';
import './gamification.css';

const UnlockPopup = lazy(() => import('./UnlockPopup.jsx'));

const Bar = ({ percent, label }) => (
  <div className="gwt-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
    <span style={{ width: `${percent}%` }} />
  </div>
);

const designOf = (a) => getDesign(a.artwork, a.rarity);

function Card({ a, index, onOpen }) {
  const design = designOf(a);
  return (
    <button
      type="button"
      className={`gwt-card ${a.unlocked ? 'is-unlocked' : 'is-locked'}`}
      style={{ ...themeVars(design), '--i': index }}
      onClick={() => onOpen(a)}
      aria-label={`${a.name}, ${a.threshold} day streak, ${a.unlocked ? `unlocked ${formatDate(a.unlockedAt)}` : `locked, ${a.progress.percent}% complete`}. Play unlock video`}
    >
      <span className="gwt-card__top">
        <span className="gwt-rarity">{rarityLabel(a.rarity)}</span>
        {!a.unlocked && <Lock size={15} className="gwt-card__lock" />}
      </span>
      <span className="gwt-card__art">
        <TrophyArt artwork={design.key} locked={!a.unlocked} />
        <span className="gwt-card__play" aria-hidden="true"><Play size={13} fill="currentColor" /></span>
      </span>
      <span className="gwt-card__name">{a.name}</span>
      <span className="gwt-card__meta">{a.threshold} day streak</span>
      {a.unlocked ? (
        <span className="gwt-card__date"><CalendarCheck size={13} /> {formatDate(a.unlockedAt)}</span>
      ) : (
        <span className="gwt-card__progress">
          <span className="gwt-bar"><span style={{ width: `${a.progress.percent}%` }} /></span>
          <span>{a.progress.current}/{a.progress.target}</span>
        </span>
      )}
    </button>
  );
}

function Detail({ a, onClose, onReplay }) {
  const titleId = useId();
  const design = designOf(a);
  return (
    <TrophyDialog labelledBy={titleId} onClose={onClose} closeOnBackdrop className={`gwt-detail ${a.unlocked ? 'is-unlocked' : 'is-locked'}`} style={themeVars(design)} backdrop={<div className="gwt-aura" />}>
      <div className="gwt-detail__body">
        <div className="gwt-detail__stage gwt-detail__stage--video">
          <TrophyVideo
            key={design.key}
            artwork={design.key}
            name={a.name}
            tag={a.unlocked ? null : 'Preview'}
            fallback={<LottiePlayer name={hasAnimation(a.animation) ? a.animation : design.key} fallback={<TrophyArt artwork={design.key} />} />}
          />
        </div>
        <div className="gwt-detail__copy">
          <span className="gwt-rarity">{rarityLabel(a.rarity)}</span>
          <h2 id={titleId}>{a.name}</h2>
          <p className="gwt-detail__title">{a.title}</p>
          <p className="gwt-detail__desc">{a.description}</p>
          <dl className="gwt-detail__facts">
            <div><dt>Milestone</dt><dd>{a.threshold} day streak</dd></div>
            <div><dt>Status</dt><dd>{a.unlocked ? 'Unlocked' : 'Locked'}</dd></div>
            {a.unlocked
              ? <div><dt>Unlocked on</dt><dd>{formatDate(a.unlockedAt)}</dd></div>
              : <div><dt>Remaining</dt><dd>{days(a.progress.remaining)}</dd></div>}
          </dl>
          {a.unlocked ? (
            <>
              <blockquote className="gwt-detail__quote">“{a.message}”</blockquote>
              <button type="button" className="gwt-btn" onClick={() => onReplay(a)}><Play size={15} /> Replay celebration</button>
            </>
          ) : (
            <div className="gwt-detail__progress">
              <Bar percent={a.progress.percent} label={`Progress towards ${a.name}`} />
              <span>{a.progress.current} of {days(a.progress.target)}</span>
              <span className="gwt-detail__hint">This is a preview. Keep your streak going to earn it.</span>
            </div>
          )}
        </div>
      </div>
    </TrophyDialog>
  );
}

const FILTERS = [['all', 'All'], ['unlocked', 'Unlocked'], ['locked', 'Locked']];

export default function TrophyCollection() {
  const { user } = useAuth();
  const userId = String(user?._id || user?.id || '');
  const [data, setData] = useState(() => cachedCollection(userId));
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [replay, setReplay] = useState(null);

  const load = useCallback((force = false) => {
    setError(false);
    return fetchCollection(userId, { force }).then(setData, () => setError(true));
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const closeDetail = useCallback(() => setSelected(null), []);
  const startReplay = useCallback((a) => { setSelected(null); setReplay({ ...a, alsoUnlocked: 0 }); }, []);
  const endReplay = useCallback(() => setReplay(null), []);

  if (!data && !error) return <TrophySkeleton />;

  if (!data) {
    return (
      <div className="gwt-page">
        <div className="gwt-hall gwt-hall--empty" role="status">
          <Trophy size={36} />
          <h1>Trophies are unavailable</h1>
          <p>Your workouts and streak are safe. Please try again in a moment.</p>
          <button type="button" className="gwt-btn gwt-btn--primary" onClick={() => load(true)}><RotateCcw size={15} /> Try again</button>
        </div>
      </div>
    );
  }

  const { achievements, current, next, progress: p } = data;
  const hero = current || next || achievements[0];
  const heroDesign = hero ? designOf(hero) : getDesign();
  const list = achievements.filter((a) => filter === 'all' || (filter === 'unlocked') === a.unlocked);
  const overall = p.totalCount ? Math.round((p.unlockedCount / p.totalCount) * 100) : 0;

  return (
    <div className="gwt-page">
      <div className="gwt-hall" style={themeVars(heroDesign)}>
        <section className="gwt-hero">
          <div className="gwt-hero__copy">
            <div className="gwt-kicker"><Trophy size={14} /> Trophy hall</div>
            <h1>Your achievements</h1>
            <div className="gwt-level">
              <span className="gwt-level__badge"><Crown size={18} />{p.level}</span>
              <div>
                <small>Current level</small>
                <strong>{current ? current.title : 'Rookie'}</strong>
              </div>
            </div>
            <div className="gwt-next">
              {next ? (
                <>
                  <div className="gwt-next__row">
                    <span><Target size={15} /> Next: <b>{next.name}</b></span>
                    <span>{next.progress.current}/{next.progress.target} days</span>
                  </div>
                  <Bar percent={next.progress.percent} label={`Progress towards ${next.name}`} />
                  <small>{days(next.progress.remaining)} to go</small>
                </>
              ) : <p className="gwt-next__done">Every trophy is yours. Legendary work.</p>}
            </div>
          </div>
          {hero && (
            <button type="button" className="gwt-hero__art" onClick={() => setSelected(hero)} aria-label={`View ${hero.name}`}>
              <TrophyArt artwork={heroDesign.key} locked={!current} />
            </button>
          )}
        </section>

        <section className="gwt-stats" aria-label="Trophy statistics">
          {[
            [Trophy, 'Unlocked', p.unlockedCount, `${overall}% complete`],
            [Award, 'Available', p.totalCount, `${p.totalCount - p.unlockedCount} still locked`],
            [Flame, 'Current streak', p.currentStreak, p.currentStreak === 1 ? 'day' : 'days'],
            [Crown, 'Longest streak', p.longestStreak, p.longestStreak === 1 ? 'day' : 'days'],
          ].map(([Icon, label, value, hint]) => (
            <div key={label} className="gwt-stat">
              <Icon size={20} />
              <div><small>{label}</small><strong>{value}</strong><span>{hint}</span></div>
            </div>
          ))}
        </section>

        <div className="gwt-toolbar">
          <h2>Collection</h2>
          <div className="gwt-filters" role="group" aria-label="Filter trophies">
            {FILTERS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
            ))}
          </div>
        </div>

        {list.length ? (
          <div className="gwt-grid">
            {list.map((a, i) => <Card key={a.key} a={a} index={i} onOpen={setSelected} />)}
          </div>
        ) : (
          <p className="gwt-empty">
            {filter === 'unlocked' ? `No trophies yet. Reach a ${next?.threshold ?? 3} day streak to earn your first.` : 'Nothing left to unlock.'}
          </p>
        )}
      </div>
      {selected && <Detail key={selected.key} a={selected} onClose={closeDetail} onReplay={startReplay} />}
      {replay && <Suspense fallback={null}><UnlockPopup achievement={replay} onClose={endReplay} /></Suspense>}
    </div>
  );
}
