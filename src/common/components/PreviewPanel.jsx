import { useMemo } from 'react';
import { sanitizeHtml } from '../utils/sanitize.js';
import { isLightBackground } from '../../context/themeConstants.js';

export function PreviewPanel({ title = 'Live Preview', children, panel = 'website', themeColors = null, fontStyle = null }) {
  const light = themeColors?.background ? isLightBackground(themeColors.background) : false;
  const scopedStyle = themeColors ? {
    '--color-primary': themeColors.primary,
    '--color-secondary': themeColors.secondary,
    '--color-background': themeColors.background,
    '--color-surface': themeColors.surface,
    '--color-accent': themeColors.accent,
    '--color-text': light ? '#0f172a' : '#f0f0f0',
    '--color-text-muted': light ? '#64748b' : '#a3a3a3',
    '--color-border': light ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.08)',
    '--primary': themeColors.primary,
    '--background': themeColors.background,
    '--card': themeColors.surface,
    fontFamily: fontStyle ? `'${fontStyle}', sans-serif` : undefined,
  } : undefined;

  return (
    <div className="preview-frame" data-panel={panel} style={scopedStyle}>
      <div style={{
        padding: '10px 16px',
        borderBottom: '1px solid var(--color-border)',
        fontSize: '0.75rem',
        color: 'var(--color-text-muted)',
        display: 'flex',
        justifyContent: 'space-between',
        background: 'var(--color-surface)',
      }}>
        <span>{title}</span>
        <span style={{ textTransform: 'capitalize' }}>{panel} panel</span>
      </div>
      <div className="preview-content">{children}</div>
    </div>
  );
}

export function HtmlPreview({ html }) {
  const clean = useMemo(() => sanitizeHtml(html), [html]);
  return (
    <div
      className="preview-content"
      style={{ padding: '24px', lineHeight: 1.7 }}
      dangerouslySetInnerHTML={{ __html: clean || '<p style="color:var(--color-text-muted)">Nothing to preview yet.</p>' }}
    />
  );
}
