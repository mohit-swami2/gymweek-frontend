import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Dumbbell, ChevronRight, Menu, X } from 'lucide-react';
import { MagneticButton } from './MagneticButton.jsx';
import { navLinkTo } from './navUtils.js';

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

  useEffect(() => { setOpen(false); }, [location.key]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <motion.nav
      className="gw-nav"
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="gw-container">
        <div className="gw-nav__inner">
          <Link to="/" className="gw-nav__brand">
            <span className="gw-nav__logo">
              <Dumbbell size={16} strokeWidth={2.5} />
            </span>
            <span className="gw-nav__name">{content.brandName || 'GYMWEEK'}</span>
          </Link>

          <div className="gw-nav__links">
            {links.map((l) => (
              <Link key={l.label} to={navLinkTo(l.href)} className="gw-nav__link">
                {l.label}
              </Link>
            ))}
          </div>

          <div className="gw-nav__actions">
            <Link to="/auth/login" className="gw-nav__login">{content.loginLabel || 'Login'}</Link>
            <MagneticButton variant="primary" size="sm" to="/auth/register">
              {content.ctaLabel || 'Get Started'}
              <ChevronRight size={16} strokeWidth={2.5} />
            </MagneticButton>
            <button type="button" className="gw-nav__toggle" onClick={() => setOpen(!open)}
              aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="gw-mobile-menu">
              {open ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="gw-nav__mobile" id="gw-mobile-menu">
            {links.map((l) => (
              <Link key={l.label} to={navLinkTo(l.href)} onClick={() => setOpen(false)}>{l.label}</Link>
            ))}
            <Link to="/auth/login" onClick={() => setOpen(false)}>{content.loginLabel || 'Login'}</Link>
          </div>
        )}
      </div>
    </motion.nav>
  );
}
