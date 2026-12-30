import { useEffect, useState } from 'react';

const TOKEN_RE = /^[a-f0-9]{64}$/i;

// Memory only, so the token survives React StrictMode remounts but is never persisted.
let resetToken = '';
let resetPath = '';

/** Moves a reset token from #token= (or legacy ?token=) into memory and strips it from the URL. */
export function captureResetToken() {
  if (typeof window === 'undefined') return '';
  const { location } = window;
  const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
  const queryParams = new URLSearchParams(location.search);

  // Leave unrelated hashes and query strings (e.g. Telegram, anchors) alone.
  if (location.pathname.startsWith('/telegram')) return '';
  if (!hashParams.has('token') && !queryParams.has('token')) {
    return resetPath === location.pathname ? resetToken : '';
  }

  const candidate = hashParams.get('token') || queryParams.get('token') || '';
  resetToken = TOKEN_RE.test(candidate) ? candidate : '';
  resetPath = location.pathname;
  window.history.replaceState(window.history.state, '', location.pathname);
  return resetToken;
}

export function clearResetToken() {
  resetToken = '';
  resetPath = '';
}

export function useResetToken() {
  const [token, setToken] = useState(captureResetToken);

  // Opening a second reset link in the same tab only changes the hash.
  useEffect(() => {
    const onHashChange = () => setToken(captureResetToken());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return token;
}

export default useResetToken;
