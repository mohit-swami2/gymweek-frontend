import { cloneElement, useId } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, KeyRound, ShieldCheck } from 'lucide-react';
import { FitnessArtwork } from '../../common/components/FitnessArtwork.jsx';

export function AuthField({ label, children }) {
  const id = useId();
  return (
    <div className="ua-field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
    </div>
  );
}

export function AuthLayout({ title, subtitle, children, admin = false, kind }) {
  const mode = kind || (/sign in|login/i.test(title || '') ? 'login' : 'recovery');
  const Icon = admin ? ShieldCheck : mode === 'login' ? null : KeyRound;

  return (
    <main className={`ua-page${admin ? ' ua-page--admin' : ''}`}>
      <div className="ua-box">
        <aside className="ua-showcase" aria-hidden="true">
          <div className="ua-showcase__eyebrow">
            {admin ? 'The team behind your progress' : 'Your week. Your strength.'}
          </div>
          <FitnessArtwork className="ua-showcase__art" />
          <div className="ua-showcase__copy">
            <h2>
              {admin
                ? <>Keep the <br />community <br />moving.</>
                : <>Small steps. <br />Stronger you.</>}
            </h2>
            <p>
              {admin
                ? 'Manage the GymWeek experience from one place.'
                : 'Plan your training, track your progress, and build habits that last.'}
            </p>
          </div>
        </aside>
        <section className="ua-panel">
          <div className="ua-panel__top">
            <Link to="/" className="ua-brand">
              <span className="ua-brand__icon"><Dumbbell size={20} /></span>
              <span>GYM<b>WEEK</b></span>
              {admin && <small>ADMIN</small>}
            </Link>
            {Icon && <span className="ua-panel__icon" aria-hidden="true"><Icon size={24} /></span>}
          </div>
          <div className="ua-panel__heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </section>
      </div>
    </main>
  );
}
