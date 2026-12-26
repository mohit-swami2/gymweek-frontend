const AVATAR_COLORS = ['#ffab66', '#b69cff', '#c4b0ff', '#65c8ff', '#c8ff00'];

export const formatAdminDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export function AdminAvatar({ name, children }) {
  const text = String(name || '?').trim();
  const initials = text.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || '?';
  const index = Array.from(text).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_COLORS.length;
  return (
    <span className="admin-avatar" style={{ '--c': AVATAR_COLORS[index] }} aria-hidden="true">
      {children || initials}
    </span>
  );
}

export function AdminPerson({ name, subtitle, children }) {
  return (
    <div className="admin-person">
      <AdminAvatar name={name}>{children}</AdminAvatar>
      <div className="admin-person__text">
        <strong>{name || '—'}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
    </div>
  );
}

export function AdminStats({ items }) {
  return (
    <div className="admin-stats">
      {items.map(({ key, label, value, description, icon: Icon, color = 'var(--color-primary)', secondary }) => (
        <div
          key={key || label}
          className={`card admin-stat-card${secondary ? ' admin-stat-card--secondary' : ''}`}
          style={{ '--c': color }}
        >
          <div className="admin-stat-card__content">
            <div className="admin-stat-card__label">{label}</div>
            <div className="admin-stat-card__value">{typeof value === 'number' ? value.toLocaleString() : (value ?? 0)}</div>
            {description && <div className="admin-stat-card__description">{description}</div>}
          </div>
          {!secondary && Icon && (
            <div className="admin-stat-card__icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" className="admin-stat-card__ring-track" />
                <circle cx="24" cy="24" r="20" className="admin-stat-card__ring" />
              </svg>
              <Icon size={18} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
