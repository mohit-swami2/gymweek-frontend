/**
 * API base URL for Cloudflare Pages / Vercel / local dev.
 * - Local dev: leave VITE_API_URL empty (Vite proxy handles /api)
 * - Cloudflare Pages: set VITE_API_URL=https://api.your-domain.com at build time
 */
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/** Forces HTTPS for any non-local API host. */
export const toSecureBase = (value) => {
  const base = (value || '').trim().replace(/\/$/, '');
  if (!base) return '';
  const url = new URL(base);
  if (url.protocol === 'http:' && !LOCAL_HOSTS.includes(url.hostname)) url.protocol = 'https:';
  return url.href.replace(/\/$/, '');
};

export const API_BASE_URL = toSecureBase(import.meta.env.VITE_API_URL);

export const WEBSITE_API_BASE = `${API_BASE_URL}/api/website`;
export const ADMIN_API_BASE = `${API_BASE_URL}/api/admin`;

export const isCloudflareProductionBuild =
  import.meta.env.PROD && Boolean(import.meta.env.VITE_API_URL);
