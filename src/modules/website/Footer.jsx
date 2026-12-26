import { WebsiteBrand, WebsiteLink } from './WebsiteBrand.jsx';

const DEFAULT_LINKS = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Login', href: '/auth/login' },
  { label: 'Sign Up', href: '/auth/register' },
  { label: 'Admin', href: '/admin/login' },
];

export function Footer({ section }) {
  const content = section?.content || {};
  const links = content.links?.length ? content.links : DEFAULT_LINKS;
  const copyright = content.copyright || 'GymWeek. All rights reserved.';

  return (
    <footer className="uw-footer">
      <div>
        <WebsiteBrand name={content.brandName || 'GYMWEEK'} />
        <p>Your week. Your strength.</p>
      </div>
      <nav className="uw-footer__links" aria-label="Footer navigation">
        {links.map((l, i) => (
          <WebsiteLink key={`${l.label}-${i}`} href={l.href}>{l.label}</WebsiteLink>
        ))}
      </nav>
      <small>&copy; {new Date().getFullYear()} {copyright}</small>
    </footer>
  );
}
