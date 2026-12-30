import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { assertSafeEnv, buildCsp, buildHeadersFile, findSecret } from '../security-plugin.js';

const root = path.resolve(decodeURIComponent(new URL('..', import.meta.url).pathname));
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : /\.(jsx?|html)$/.test(e.name) ? [p] : [];
});
const sources = walk(path.join(root, 'src')).map((f) => ({ f: path.relative(root, f), s: fs.readFileSync(f, 'utf8') }));

test('build rejects secrets and plain HTTP in public env', () => {
  assert.throws(() => assertSafeEnv({ VITE_API_KEY: 'abc' }));
  assert.throws(() => assertSafeEnv({ VITE_X: 'mongodb+srv://u:p@host' }));
  assert.throws(() => assertSafeEnv({ VITE_API_URL: 'http://api.example.com' }));
  assert.equal(assertSafeEnv({ VITE_API_URL: 'https://api.example.com/' }), 'https://api.example.com');
});

test('CSP and security headers are strict', () => {
  const csp = buildCsp('https://api.example.com');
  assert.match(csp, /script-src 'self';/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  const headers = buildHeadersFile('');
  for (const h of ['Strict-Transport-Security', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    assert.ok(headers.includes(h), h);
  }
  assert.match(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'), /Content-Security-Policy/);
});

test('source has no secrets, stored tokens or direct database access', () => {
  for (const { f, s } of sources) {
    assert.ok(!findSecret(s), f);
    assert.doesNotMatch(s, /(local|session)Storage\.setItem\([^)]*token/i, f);
    assert.doesNotMatch(s, /from ['"](mongodb|mongoose)['"]/, f);
    assert.doesNotMatch(s, /Bearer /, f);
    assert.doesNotMatch(s, /\beval\(|new Function\(|document\.write/, f);
  }
});

test('HTML injection points use sanitized content', () => {
  for (const { f, s } of sources) {
    if (/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(s)) assert.match(s, /sanitizeHtml/, f);
  }
});

test('protected routes are guarded', () => {
  const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8');
  for (const line of app.split('\n').filter((l) => /path="\/(dashboard|planner|log|history|progress|profile|workout|admin\/\*)/.test(l))) {
    assert.match(line, /<(UserRoute|AdminRoute)>/, line);
  }
});

test('same-origin API proxy keeps sessions first-party and strips forged headers', async () => {
  const { proxyApi } = await import('../functions/_lib/apiProxy.js');
  const realFetch = globalThis.fetch;
  let seen;
  globalThis.fetch = async (url, init) => {
    seen = { url, ...init };
    const headers = new Headers({ 'content-type': 'application/json', 'access-control-allow-origin': '*' });
    headers.append('set-cookie', 'gw_user_session=abc; Path=/api; HttpOnly; Secure; Partitioned; SameSite=None');
    headers.append('set-cookie', 'gw_admin_session=def; Domain=api.example.com; Path=/api; HttpOnly; Secure; SameSite=None');
    headers.append('set-cookie', 'other=1');
    return new Response('{"success":true}', { headers });
  };
  try {
    const env = { VITE_API_URL: 'https://api.example.com/', API_PROXY_SECRET: 's'.repeat(40) };
    const res = await proxyApi(new Request('https://site.example.com/api/website/auth/login?a=1', {
      method: 'POST',
      body: '{"a":1}',
      headers: {
        'content-type': 'application/json', 'x-auth-mode': 'cookie', origin: 'https://site.example.com',
        cookie: 'theme=dark; gw_user_session=old', 'cf-connecting-ip': '203.0.113.9',
        'x-gw-client-ip': '1.1.1.1', 'x-forwarded-for': '1.1.1.1', authorization: 'Bearer x',
      },
    }), env);
    assert.equal(seen.url, 'https://api.example.com/api/website/auth/login?a=1');
    assert.equal(new TextDecoder().decode(seen.body), '{"a":1}');
    assert.equal(seen.headers.get('cookie'), 'gw_user_session=old');
    assert.equal(seen.headers.get('origin'), 'https://site.example.com');
    assert.equal(seen.headers.get('x-gw-client-ip'), '203.0.113.9');
    assert.equal(seen.headers.get('x-gw-proxy-secret'), env.API_PROXY_SECRET);
    assert.equal(seen.headers.get('x-forwarded-for'), null);
    assert.equal(seen.headers.get('authorization'), null);
    assert.equal(res.headers.get('x-gw-api-proxy'), 'https://api.example.com');
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    assert.deepEqual(res.headers.getSetCookie(), [
      'gw_user_session=abc; Path=/api; HttpOnly; Secure; SameSite=Lax',
      'gw_admin_session=def; Path=/api; HttpOnly; Secure; SameSite=Lax',
    ]);

    await proxyApi(new Request('https://site.example.com/api/website/bootstrap', {
      headers: { 'cf-connecting-ip': '203.0.113.9', 'x-gw-proxy-secret': 'forged', 'x-gw-client-ip': '1.1.1.1' },
    }), {});
    assert.equal(seen.headers.get('x-gw-proxy-secret'), null);
    assert.equal(seen.headers.get('x-gw-client-ip'), null);
    assert.equal((await proxyApi(new Request('https://site.example.com/api/telegram/cron'), env)).status, 404);
  } finally {
    globalThis.fetch = realFetch;
  }
});
