import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { WebsiteBrand, WebsiteLink } from './WebsiteBrand.jsx';

const DEFAULT_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
  { label: 'Terms', href: '/terms' },
];

export function Navbar({ section }) {
  const content = section?.content || {};
  const links = content.links?.length ? content.links : DEFAULT_LINKS;
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const ref = useRef(null);
  const menuId = useId();

  useEffect(() => { setOpen(false); }, [location.key]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onPointer = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <header className="uw-nav" ref={ref}>
      <div className="uw-nav__inner">
        <WebsiteBrand name={content.brandName || 'GYMWEEK'} />
        <nav className="uw-nav__links" aria-label="Main navigation">
          {links.map((l, i) => (
            <WebsiteLink key={`${l.label}-${i}`} href={l.href}
              aria-current={l.href === location.pathname ? 'page' : undefined}>
              {l.label}
            </WebsiteLink>
          ))}
        </nav>
        <div className="uw-nav__actions">
          <Link to="/auth/login" className="uw-nav__login">{content.loginLabel || 'Login'}</Link>
          <Link to="/auth/register" className="uw-btn uw-btn--primary uw-nav__cta">
            {content.ctaLabel || 'Get started'}
            <ArrowUpRight size={16} />
          </Link>
          <button type="button" className="uw-nav__toggle" onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls={menuId}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="uw-nav__mobile" id={menuId} aria-label="Mobile navigation">
          {links.map((l, i) => (
            <WebsiteLink key={`${l.label}-${i}`} href={l.href} onClick={() => setOpen(false)}>{l.label}</WebsiteLink>
          ))}
          <Link to="/auth/login" onClick={() => setOpen(false)}>{content.loginLabel || 'Login'}</Link>
          <Link to="/auth/register" className="uw-btn uw-btn--primary" onClick={() => setOpen(false)}>
            {content.ctaLabel || 'Get started'} <ArrowUpRight size={16} />
          </Link>
        </nav>
      )}
    </header>
  );
}
