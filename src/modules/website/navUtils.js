import { safeUrl } from '../../common/utils/sanitize.js';

/** React Router `to` for nav links — hash anchors always route via home. */
export function navLinkTo(rawHref) {
  const href = safeUrl(rawHref, '/');
  if (href.startsWith('#')) {
    return { pathname: '/', hash: href.slice(1) };
  }
  return href;
}

export function scrollToSection(hash) {
  if (!hash || typeof hash !== 'string') return;
  let id = hash.replace(/^#/, '');
  if (!id) return;
  try { id = decodeURIComponent(id); } catch { /* Use the original anchor. */ }
  const el = document.getElementById(id);
  if (el && typeof el.scrollIntoView === 'function') {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }
}
