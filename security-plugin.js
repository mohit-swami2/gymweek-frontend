import fs from 'fs';
import path from 'path';

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

const SECRET_NAME = /SECRET|PASSWORD|PASSWD|PRIVATE|TOKEN|CREDENTIAL|API_?KEY|MONGO|DATABASE|AWS|SMTP|SERVICE_ROLE/i;
const SECRET_VALUE = [
  /mongodb(\+srv)?:\/\/[^\s"'`$]+@/,
  /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/,
  /\b(sk|rk)_live_[A-Za-z0-9]{16,}/,
  /\bgh[pousr]_[A-Za-z0-9]{36}\b/,
];

export const findSecret = (text) => SECRET_VALUE.some((re) => re.test(text));

/** Every VITE_ variable is public, so refuse to build with anything that looks secret. */
export function assertSafeEnv(env) {
  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith('VITE_') || !value) continue;
    if (SECRET_NAME.test(key) || findSecret(value)) {
      throw new Error(`${key} looks like a secret. VITE_ variables are exposed in the browser; keep secrets on the backend.`);
    }
  }
  const api = (env.VITE_API_URL || '').trim();
  if (!api) return '';
  const url = new URL(api);
  if (url.protocol !== 'https:' && !LOCAL.has(url.hostname)) {
    throw new Error('VITE_API_URL must use HTTPS.');
  }
  return url.origin;
}

export function buildCsp(apiOrigin = '', { telegram = false, meta = false } = {}) {
  const api = apiOrigin ? ` ${apiOrigin}` : '';
  const secureApi = !apiOrigin || apiOrigin.startsWith('https:');
  const directives = [
    "default-src 'self'",
    `script-src 'self'${telegram || meta ? ' https://telegram.org' : ''}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src 'self' data: blob: https:${api}`,
    `media-src 'self' blob: https:${api}`,
    `connect-src 'self'${api} https://*.amazonaws.com`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ];
  if (!meta) {
    directives.push(telegram ? 'frame-ancestors https://web.telegram.org https://*.telegram.org' : "frame-ancestors 'none'");
  }
  if (secureApi && !meta) directives.push('upgrade-insecure-requests');
  return `${directives.join('; ')};`;
}

export const COMMON_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

export function buildHeadersFile(apiOrigin) {
  const common = Object.entries(COMMON_HEADERS).map(([k, v]) => `  ${k}: ${v}`).join('\n');
  return `/*
${common}
  X-Frame-Options: DENY
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: ${buildCsp(apiOrigin)}

/telegram
  ! X-Frame-Options
  ! Cross-Origin-Opener-Policy
  ! Content-Security-Policy
  Content-Security-Policy: ${buildCsp(apiOrigin, { telegram: true })}

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
}

export default function securityPlugin(env) {
  const apiOrigin = assertSafeEnv(env);
  let outDir;
  return {
    name: 'gymweek-security',
    apply: 'build',
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    transformIndexHtml() {
      // Fallback for hosts that ignore _headers.
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: buildCsp(apiOrigin, { meta: true }) }, injectTo: 'head-prepend' }];
    },
    generateBundle(_opts, bundle) {
      for (const file of Object.values(bundle)) {
        const text = file.type === 'chunk' ? file.code : (typeof file.source === 'string' ? file.source : '');
        if (findSecret(text)) this.error(`Possible secret found in build output: ${file.fileName}`);
      }
    },
    closeBundle() {
      if (outDir && fs.existsSync(outDir)) fs.writeFileSync(path.join(outDir, '_headers'), buildHeadersFile(apiOrigin));
    },
  };
}
