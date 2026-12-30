import { safeUrl } from '../../common/utils/sanitize.js';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DEFAULT_TESTIMONIALS = [
  {
    quote: 'Planning my entire week used to take forever. Now I open GymWeek and know exactly what to train.',
    authorName: 'Sarah Mitchell',
    authorDesignation: 'Member since 2025',
    rating: 5,
  },
  {
    quote: 'Seeing my progress week after week keeps me motivated. The streak reminders help me stay consistent.',
    authorName: 'James Carter',
    authorDesignation: 'Strength training',
    rating: 5,
  },
  {
    quote: 'I log my workouts, track my water, and check my progress in one place. It fits easily into my day.',
    authorName: 'Priya Shah',
    authorDesignation: 'Building healthy habits',
    rating: 5,
  },
];

const COLORS = ['#c8ff00', '#b69cff', '#ffab66', '#65c8ff'];

function Avatar({ testimonial, index }) {
  const [failed, setFailed] = useState(false);
  const name = testimonial.authorName || '';
  const avatar = safeUrl(testimonial.avatarUrl);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
  const color = COLORS[Array.from(name).reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length] || COLORS[index % 4];

  return (
    <span className="uw-avatar" style={{ '--c': color }} aria-hidden="true">
      {avatar && !failed
        ? <img src={avatar} alt="" loading="lazy" onError={() => setFailed(true)} />
        : initials}
    </span>
  );
}

export function Testimonials({ testimonials = [], title, subtitle }) {
  const [page, setPage] = useState(0);
  const items = Array.isArray(testimonials) && testimonials.length ? testimonials : DEFAULT_TESTIMONIALS;
  const pages = Math.ceil(items.length / 3);
  const currentPage = Math.min(page, pages - 1);
  const visible = items.slice(currentPage * 3, currentPage * 3 + 3);

  return (
    <section id="testimonials" className="uw-section">
      <div className="uw-section-head">
        <div>
          <div className="uw-kicker">The Gym Week community</div>
          <h2>{title || <>Real people.<br /><span className="uw-lime">Real progress.</span></>}</h2>
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="uw-grid3">
        {visible.map((t, i) => {
          const rating = Math.max(0, Math.min(5, Math.round(Number(t.rating ?? 5))));
          return (
            <article key={t._id || `${t.authorName}-${i}`} className={`uw-card uw-testimonial uw-testimonial--${i + 1}`}>
              <div className="uw-stars" aria-label={`${rating} out of 5 stars`}>
                {'★'.repeat(rating)}
                {rating < 5 && <span className="uw-stars__empty">{'☆'.repeat(5 - rating)}</span>}
              </div>
              <blockquote>&ldquo;{t.quote}&rdquo;</blockquote>
              <div className="uw-person">
                <Avatar key={t.avatarUrl || 'initials'} testimonial={t} index={i} />
                <div>
                  <b>{t.authorName}</b>
                  {t.authorDesignation && <small>{t.authorDesignation}</small>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {pages > 1 && (
        <div className="uw-pagination" aria-label="Testimonial pages">
          <button type="button" className="uw-btn" onClick={() => setPage((currentPage - 1 + pages) % pages)} aria-label="Previous testimonials">
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">{currentPage + 1} / {pages}</span>
          <button type="button" className="uw-btn" onClick={() => setPage((currentPage + 1) % pages)} aria-label="Next testimonials">
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
