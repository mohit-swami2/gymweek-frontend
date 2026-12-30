import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { clearApiCache, onSessionExpired } from '../../common/api/client.js';

const MAX_TIMER = 2 ** 31 - 1;
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gymweek-session') : null;

/** Removes tokens left by older builds and any locally buffered user data. */
export function purgeLocalData({ drafts = false } = {}) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (/^gymweek_.*token/.test(key) || (drafts && key.startsWith('gymweek_live_draft_'))) localStorage.removeItem(key);
    }
    for (const key of Object.keys(sessionStorage)) {
      if (/token/i.test(key)) sessionStorage.removeItem(key);
    }
  } catch { /* Storage unavailable. */ }
}

export const broadcastLogout = (kind) => channel?.postMessage({ type: 'logout', kind });

/** Ends the local session when it expires, the API rejects it, or another tab signs out. */
export function useSessionGuard(kind, active, expiresAt, onEnd) {
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  useEffect(() => {
    if (!active) return undefined;
    let ended = false;
    let timer;
    const end = (expired) => {
      if (ended) return;
      ended = true;
      clearApiCache();
      purgeLocalData({ drafts: kind === 'user' });
      endRef.current();
      if (expired) toast.info('Your session has expired. Please sign in again.', { id: 'session-expired' });
    };

    const deadline = Date.parse(expiresAt);
    const check = () => {
      if (!Number.isFinite(deadline)) return;
      clearTimeout(timer);
      const left = deadline - Date.now();
      if (left <= 0) end(true);
      else timer = setTimeout(check, Math.min(left, MAX_TIMER));
    };
    const onMessage = (event) => {
      if (event.data?.type === 'logout' && event.data.kind === kind) end(false);
    };

    check();
    const unsubscribe = onSessionExpired((k) => { if (k === kind) end(true); });
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    channel?.addEventListener('message', onMessage);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      channel?.removeEventListener('message', onMessage);
    };
  }, [kind, active, expiresAt]);
}
