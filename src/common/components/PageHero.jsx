import { FitnessArtwork } from './FitnessArtwork.jsx';

export function PageHero({ eyebrow, title, description, actions, className = '' }) {
  return (
    <header className={`page-hero ${className}`.trim()}>
      <div className="page-hero__content">
        {eyebrow && <div className="page-hero__eyebrow"><span />{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {actions && <div className="page-hero__actions">{actions}</div>}
      </div>
      <FitnessArtwork className="page-hero__art" />
    </header>
  );
}
