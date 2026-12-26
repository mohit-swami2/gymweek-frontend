
/** React Router `to` for nav links — hash anchors always route via home. */
export function navLinkTo(href) {
  if (!href) return '/';
  if (href.startsWith('#')) {
    return { pathname: '/', hash: href.slice(1) };
  }
  return href;
}

export function scrollToSection(hash) {
  if (!hash) return;
  let id = hash.replace(/^#/, '');
  try { id = decodeURIComponent(id); } catch { /* Use the original anchor. */ }
  const el = document.getElementById(id);
  if (el) {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }
}
