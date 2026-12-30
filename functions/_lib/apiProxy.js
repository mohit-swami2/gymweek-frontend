/**
 * Serves the API from the site's own origin (/api/*), so the session cookie is
 * first-party and survives browsers that block third-party cookies.
 */
const DEFAULT_API = 'https://api-gymweek.vercel.app';
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const MAX_BODY_BYTES = 10 * 1024 * 1024;

const REQUEST_HEADERS = [
  'accept', 'accept-language', 'content-type', 'origin', 'user-agent',
  'x-auth-mode', 'x-timezone', 'x-telegram-init-data', 'x-request-id',
];
const RESPONSE_HEADERS = [
  'content-type', 'content-disposition', 'retry-after', 'ratelimit', 'ratelimit-policy', 'x-request-id',
];
const SESSION_COOKIE = /^gw_(user|admin)_session=/;
// Server-to-server endpoints are called on the API host directly.
const BLOCKED = /^\/api\/telegram\/(cron|webhook)(\/|$)/i;

const json = (status, message, extra = {}) => new Response(
  JSON.stringify({ success: false, message, data: [] }),
  { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } },
);

function upstreamOrigin(env) {
  const url = new URL((env.API_PROXY_TARGET || env.VITE_API_URL || DEFAULT_API).trim());
  if (url.protocol !== 'https:' && !LOCAL_HOSTS.includes(url.hostname)) url.protocol = 'https:';
  return url.origin;
}

/** The cookie now belongs to this site, so cross-site attributes are dropped. */
export function toFirstPartyCookie(cookie) {
  const [pair, ...attrs] = cookie.split(';').map((part) => part.trim());
  const kept = attrs.filter((attr) => attr && !/^(samesite|partitioned|domain)(=|$)/i.test(attr));
  return [pair, ...kept, 'SameSite=Lax'].join('; ');
}

export async function proxyApi(request, env = {}) {
  const url = new URL(request.url);
  let upstream;
  try {
    upstream = upstreamOrigin(env);
  } catch {
    return json(502, 'API is not configured');
  }
  const marker = { 'x-gw-api-proxy': upstream };

  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return json(400, 'Malformed URL', marker); }
  if (!url.pathname.startsWith('/api/') || BLOCKED.test(path)) return json(404, 'Route not found', marker);

  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookies = (request.headers.get('cookie') || '').split(';').map((c) => c.trim()).filter((c) => SESSION_COOKIE.test(c));
  if (cookies.length) headers.set('cookie', cookies.join('; '));

  const ip = request.headers.get('cf-connecting-ip');
  if (ip) {
    // Vercel reads the visitor IP from this header for traffic coming through Cloudflare.
    headers.set('cf-connecting-ip', ip);
    if (env.API_PROXY_SECRET) {
      headers.set('x-gw-client-ip', ip);
      headers.set('x-gw-proxy-secret', env.API_PROXY_SECRET);
    }
  }

  let body;
  if (!['GET', 'HEAD'].includes(request.method)) {
    if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return json(413, 'Request is too large', marker);
    body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) return json(413, 'Request is too large', marker);
    if (!body.byteLength) body = undefined;
  }

  let res;
  try {
    res = await fetch(`${upstream}${url.pathname}${url.search}`, {
      method: request.method, headers, body, redirect: 'manual',
    });
  } catch {
    return json(502, 'Could not reach the server', marker);
  }
  if (res.status >= 300 && res.status < 400) return json(502, 'Unexpected response from the server', marker);

  const out = new Headers(marker);
  for (const name of RESPONSE_HEADERS) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  for (const cookie of res.headers.getSetCookie()) {
    if (SESSION_COOKIE.test(cookie)) out.append('set-cookie', toFirstPartyCookie(cookie));
  }
  out.set('cache-control', 'no-store, private');
  out.set('x-content-type-options', 'nosniff');
  out.set('content-security-policy', "default-src 'none'; frame-ancestors 'none'; sandbox");
  out.set('x-frame-options', 'DENY');
  out.set('referrer-policy', 'no-referrer');
  out.set('strict-transport-security', 'max-age=31536000; includeSubDomains');

  const empty = request.method === 'HEAD' || res.status === 204;
  return new Response(empty ? null : res.body, { status: res.status, headers: out });
}
