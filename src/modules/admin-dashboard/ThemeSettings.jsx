import { checkAll, validateOption, validateFontName, validateHexColor } from '../../common/utils/validation.js';
import { SkeletonBlock } from '../../common/components/Skeleton.jsx';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, Dumbbell } from 'lucide-react';
import { useTheme } from '../../context/ThemeProvider.jsx';
import { isLightBackground } from '../../context/themeConstants.js';
import { PreviewPanel } from '../../common/components/PreviewPanel.jsx';
import { PageHero } from '../../common/components/PageHero.jsx';
import { THEME_PRESETS } from './themePresets.js';
import { adminApi } from '../../common/api/client.js';
import './quotes.css';

const PANELS = ['website', 'user', 'admin'];

const matchesTheme = (preset, colors, fontStyle, themeMode) => {
  if (!colors) return false;
  return Object.keys(preset.colors).every((key) =>
    String(preset.colors[key]).toLowerCase() === String(colors[key] || '').toLowerCase()
  ) && preset.fontStyle === fontStyle && preset.themeMode === themeMode;
};

function ExportSheetThemes({ compact = false }) {
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.get('/export/themes')
      .then((res) => setThemes(res.data || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (t) => {
    try {
      await adminApi.patch(`/export/themes/${t._id}`, { isActive: !t.isActive });
      setThemes((prev) => prev.map((x) => (x._id === t._id ? { ...x, isActive: !x.isActive } : x)));
      toast.success(t.isActive ? 'Theme disabled' : 'Theme enabled');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <div role="status" aria-label="Loading sheet themes" aria-busy="true" style={{ width: '100%' }}><div className="gw-sk-grid"><SkeletonBlock height={150} radius={18} /><SkeletonBlock height={150} radius={18} /></div></div>;

  return (
    <div>
      {!compact && (
        <p className="admin-muted" style={{ marginBottom: '20px' }}>
          Muted palettes for PDF and printable workout sheets. Toggle availability for users.
        </p>
      )}
      {!themes.length && <div className="data-table-empty">No workout sheet themes available.</div>}
      <div className={`export-themes-grid${compact ? ' export-themes-grid--compact' : ''}`}>
        {themes.map((t) => (
          <div
            key={t._id}
            className="export-theme-card card"
            style={{
              background: t.colors?.background,
              color: t.colors?.text,
              borderColor: t.colors?.border,
              opacity: t.isActive ? 1 : 0.65,
            }}
          >
            <strong>{t.name}</strong>
            <span style={{ color: t.colors?.textMuted, fontSize: '0.8rem' }}>{t.description}</span>
            <div className="export-theme-card__swatches">
              {['background', 'text', 'accent', 'border'].map((k) => (
                <span key={k} title={k} style={{ background: t.colors?.[k] }} />
              ))}
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm export-theme-card__toggle"
              aria-pressed={Boolean(t.isActive)}
              onClick={() => toggle(t)}
              style={{ color: t.colors?.text, borderColor: t.colors?.border }}
            >
              {t.isActive ? 'Active' : 'Inactive'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ThemeSettings() {
  const { themes, updateTheme } = useTheme();
  const [section, setSection] = useState('panels');
  const [panel, setLocalPanel] = useState('admin');
  const [selectedPresetId, setSelectedPresetId] = useState(null);
  const [fontStyle, setFontStyle] = useState('');
  const [themeMode, setThemeMode] = useState('');
  const [colors, setColors] = useState(null);
  const [saving, setSaving] = useState(false);

  const current = themes.find((t) => t.targetPanel === panel) || {};
  const presets = THEME_PRESETS[panel] || [];

  const activePreset = presets.find((p) => p.id === selectedPresetId);
  const previewFont = fontStyle || activePreset?.fontStyle || current.fontStyle || 'Barlow';
  const previewMode = themeMode || activePreset?.themeMode || current.themeMode || 'dark';
  const previewColors = colors || activePreset?.colors || current.colors || {};

  const applyPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setFontStyle(preset.fontStyle);
    setThemeMode(preset.themeMode);
    setColors(preset.colors);
  };

  const buildPayload = () => ({
    fontStyle: previewFont,
    themeMode: previewMode,
    colors: previewColors,
  });

  const handleSave = async () => {
    if (!activePreset && !colors) {
      toast.error('Select a theme preset first');
      return;
    }
    const payload = buildPayload();
    if (!checkAll(
      validateOption(panel, PANELS, 'Panel'),
      validateOption(payload.themeMode, ['light', 'dark', 'system'], 'Theme mode'),
      validateFontName(payload.fontStyle),
      ['primary', 'secondary', 'background', 'surface', 'accent'].map((key) => validateHexColor(payload.colors[key], `Theme ${key} color`)),
    )) return;
    setSaving(true);
    try {
      await updateTheme(panel, payload);
      setSelectedPresetId(null);
      setFontStyle('');
      setThemeMode('');
      setColors(null);
      toast.success(`${panel} theme saved`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getColor = (key) => previewColors[key] || '#000';
  const previewPrimaryText = isLightBackground(previewColors.primary || '#c8ff00') ? '#10130b' : '#ffffff';

  return (
    <div className="admin-page-root theme-settings">
      <PageHero
        eyebrow="GymWeek Admin"
        title="Theme Configuration"
        description="App panel branding and workout sheet export designs."
        className="admin-page-hero"
        actions={section === 'panels' ? (
          <button type="button" className="btn-primary" onClick={handleSave} disabled={saving || !activePreset}>
            <Check size={16} /> {saving ? 'Saving...' : 'Save theme'}
          </button>
        ) : null}
      />

      <div className="theme-settings__toolbar">
        <div className="theme-settings__tabs">
          <button type="button" aria-pressed={section === 'panels'} className={section === 'panels' ? 'active' : ''} onClick={() => setSection('panels')}>
            App Panels
          </button>
          <button type="button" aria-pressed={section === 'sheets'} className={section === 'sheets' ? 'active' : ''} onClick={() => setSection('sheets')}>
            Workout Sheet Themes
          </button>
        </div>

        {section === 'panels' && (
          <div className="responsive-tabs theme-settings__panels">
            {PANELS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={panel === p}
                className={panel === p ? 'theme-panel--active' : ''}
                onClick={() => {
                  setLocalPanel(p);
                  setSelectedPresetId(null);
                  setFontStyle('');
                  setThemeMode('');
                  setColors(null);
                }}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {section === 'sheets' ? (
        <ExportSheetThemes />
      ) : (
        <div className="theme-settings__layout">
          <div className="card theme-presets">
            <h2 className="theme-presets__title">Choose a preset</h2>
            <p className="theme-presets__subtitle">{presets.length} curated themes for the {panel} panel</p>
            <div className="theme-presets__grid">
              {presets.map((preset) => {
                const isCurrent = matchesTheme(preset, current.colors, current.fontStyle, current.themeMode || 'dark');
                const isSelected = selectedPresetId ? selectedPresetId === preset.id : isCurrent;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={`theme-preset-card${isSelected ? ' theme-preset-card--active' : ''}`}
                    onClick={() => applyPreset(preset)}
                  >
                    <div className="theme-preset-card__preview" style={{ background: preset.colors.background }}>
                      <span className="theme-preset-card__mini" style={{ background: preset.colors.surface }} />
                      <span className="theme-preset-card__minib">
                        <i style={{ background: preset.colors.primary }} />
                        <span>
                          <i style={{ background: preset.colors.surface }} />
                          <i style={{ background: preset.colors.accent }} />
                        </span>
                      </span>
                    </div>
                    <div className="theme-preset-card__info">
                      <div>
                        <strong>{preset.name}</strong>
                        <span>{preset.fontStyle} · {preset.themeMode}{isCurrent ? ' · Current' : ''}</span>
                      </div>
                      {isSelected && (
                        <span className="theme-preset-card__check">
                          <Check size={14} />
                        </span>
                      )}
                    </div>
                    <div className="theme-preset-card__swatches">
                      {['background', 'surface', 'primary', 'accent'].map((key) => (
                        <span key={key} className="theme-preset-card__swatch" style={{ background: preset.colors[key] }} />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
            <button type="button" className="btn-primary theme-presets__save" onClick={handleSave} disabled={saving || !activePreset}>
              {saving ? 'Saving...' : `Save ${panel} Theme`}
            </button>
          </div>

          <div className="theme-settings__side">
            <PreviewPanel title="Live Preview" panel={panel} themeColors={previewColors} fontStyle={previewFont}>
              <div className="theme-preview" style={{ fontFamily: `'${previewFont}', sans-serif`, color: 'var(--color-text)' }}>
                <div className="admin-brand theme-preview__brand">
                  <span className="admin-brand__icon" style={{ background: getColor('primary'), color: previewPrimaryText }}><Dumbbell size={18} /></span>
                  <span className="gymweek-logo">GYM<span>WEEK</span></span>
                </div>
                <div className="theme-preview__hero" style={{ background: getColor('primary'), color: previewPrimaryText }}>
                  <small style={{ color: 'inherit' }}>Today's workout</small>
                  <h2>{activePreset?.name || 'Push your limits.'}</h2>
                </div>
                <p style={{ color: 'var(--color-text-muted)', margin: '16px 0' }}>This is how your {panel} panel will look with the selected preset.</p>
                <div className="theme-preview__buttons">
                  <button type="button" tabIndex={-1} style={{ background: getColor('primary'), color: previewPrimaryText, borderColor: getColor('primary') }}>Primary Button</button>
                  <button type="button" tabIndex={-1} style={{ borderColor: getColor('accent'), background: 'transparent', color: getColor('accent') }}>Accent Button</button>
                </div>
                <div className="theme-preview__surface" style={{ background: getColor('surface'), border: `1px solid ${getColor('secondary')}` }}>
                  <div style={{ fontSize: '0.8rem', color: getColor('accent') }}>Surface Card</div>
                  <div style={{ marginTop: '6px' }}>Sample dashboard card content</div>
                </div>
              </div>
            </PreviewPanel>

            <section className="card">
              <div className="admin-card-head"><h2>Workout sheet themes</h2></div>
              <ExportSheetThemes compact />
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
