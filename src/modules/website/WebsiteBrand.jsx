import { safeUrl } from '../../common/utils/sanitize.js';
import { Link } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import { navLinkTo, scrollToSection } from './navUtils.js';

export function WebsiteLink({ href: rawHref, children, className, onClick, ...props }) {
  const href = safeUrl(rawHref);
  if (href && /^(https?:\/\/|mailto:|tel:)/i.test(href)) {
    return <a href={href} className={className} onClick={onClick} {...props} {...(props.target === '_blank' ? { rel: 'noopener noreferrer' } : {})}>{children}</a>;
  }
  const handleClick = (event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = href?.startsWith('#') ? href : href?.startsWith('/#') ? href.slice(1) : '';
    if (hash && window.location.pathname === '/' && window.location.hash === hash) {
      scrollToSection(hash);
    }
  };
  return <Link to={navLinkTo(href)} className={className} onClick={handleClick} {...props}>{children}</Link>;
}

export function WebsiteBrand({ name = 'GYMWEEK' }) {
  const isDefault = String(name).toUpperCase() === 'GYMWEEK';
  return (
    <Link to="/" className="uw-brand">
      <span className="uw-brand__icon"><Dumbbell size={20} /></span>
      <span className="uw-brand__name">
        {isDefault ? <>GYM<b>WEEK</b></> : name}
      </span>
    </Link>
  );
}
