import DOMPurify from 'dompurify';

const SANITIZE_CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'input', 'iframe'],
  // DOMPurify drops `target` by default; the hook below secures it.
  ADD_ATTR: ['target'],
};

// Email template links such as {{resetUrl}} or {{baseUrl}}/dashboard.
const PLACEHOLDER_HREF = /^\{\{\s*[A-Za-z0-9_.-]+\s*\}\}(?:[/?#][^\s<>"'`]*)?$/;

export const isPlaceholderHref = (value) => typeof value === 'string' && PLACEHOLDER_HREF.test(value.trim());

const purifier = DOMPurify.isSupported ? DOMPurify(window) : null;

if (purifier) {
  purifier.addHook('uponSanitizeAttribute', (node, data) => {
    if (data.attrName === 'href' && node.nodeName === 'A' && isPlaceholderHref(data.attrValue)) {
      data.forceKeepAttr = true;
    }
  });

  purifier.addHook('afterSanitizeAttributes', (node) => {
    const target = node.getAttribute?.('target');
    if (target && target.trim().toLowerCase() === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

/** Allow-listed HTML for CMS content. Keeps {{placeholder}} links intact. */
export function sanitizeHtml(html) {
  if (!html || typeof html !== 'string' || !purifier) return '';
  return purifier.sanitize(html, SANITIZE_CONFIG);
}

/** Returns the URL when it is safe to navigate to or load, otherwise `fallback`. */
export function safeUrl(url, fallback = '') {
  if (typeof url !== 'string') return fallback;
  const value = url.trim();
  // Browsers strip control characters and treat "\" like "/", which hides schemes and hosts.
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value)) return fallback;

  if (value.startsWith('#')) return value;
  if (value.startsWith('/')) return value.startsWith('//') ? fallback : value;

  if (/^https?:\/\/[^/?#\s]/i.test(value)) {
    try {
      const parsed = new URL(value);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname ? value : fallback;
    } catch {
      return fallback;
    }
  }
  if (/^(mailto|tel):.+/i.test(value)) return value;
  return fallback;
}
