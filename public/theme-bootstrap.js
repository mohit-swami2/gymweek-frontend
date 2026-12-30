// Force HTTPS outside local development.
(function enforceHttps() {
  var loc = window.location;
  if (loc.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.)/.test(loc.hostname) && !/\.local$/.test(loc.hostname)) {
    loc.replace('https://' + loc.host + loc.pathname + loc.search + loc.hash);
  }
})();

/**
 * Runs before React — prevents admin/user theme flash on first paint.
 * Keep in sync with src/context/themeConstants.js defaults.
 */
(function bootstrapGymWeekTheme() {
  var STORAGE_KEY = 'gymweek_themes_v1';
  var DEFAULTS = {
    admin: {
      targetPanel: 'admin',
      fontStyle: 'Barlow',
      themeMode: 'dark',
      colors: { primary: '#c8ff00', secondary: '#111111', background: '#080908', surface: '#121411', accent: '#ff4d00' },
    },
    user: {
      targetPanel: 'user',
      fontStyle: 'Barlow',
      themeMode: 'dark',
      colors: { primary: '#c8ff00', secondary: '#111111', background: '#080808', surface: '#111111', accent: '#ff4d00' },
    },
  };

  var path = window.location.pathname;
  var panel = path.indexOf('/admin') === 0 ? 'admin'
    : (['/dashboard', '/planner', '/log', '/progress', '/profile', '/history'].some(function (p) {
      return path.indexOf(p) === 0;
    }) ? 'user' : 'website');

  if (panel === 'website') return;

  var themes = [];
  try {
    themes = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch (e) {
    themes = [];
  }

  if (!Array.isArray(themes)) themes = [];
  var theme = themes.find(function (t) { return t && t.targetPanel === panel; }) || DEFAULTS[panel];
  if (!theme) return;

  if (panel === 'admin' && theme.colors) {
    var legacy = { primary: '#3b82f6', secondary: '#1e293b', background: '#0f172a', surface: '#1e293b', accent: '#10b981' };
    var isLegacy = Object.keys(legacy).every(function (key) {
      return String(theme.colors[key] || '').toLowerCase() === legacy[key];
    }) && (theme.fontStyle || 'Inter') === 'Inter' && (theme.themeMode || 'dark') === 'dark';
    var created = Date.parse(theme.createdAt || '');
    var updated = Date.parse(theme.updatedAt || '');
    var explicitlySaved = isFinite(updated) && updated >= Date.parse('2026-12-26T12:00:00.000Z')
      && (!isFinite(created) || updated > created);
    if (isLegacy && !explicitlySaved) {
      theme = DEFAULTS.admin;
    }
  }

  var c = theme.colors || DEFAULTS[panel].colors;
  var root = document.documentElement;
  root.style.setProperty('--color-primary', c.primary);
  root.style.setProperty('--color-secondary', c.secondary);
  root.style.setProperty('--color-background', c.background);
  root.style.setProperty('--color-surface', c.surface);
  root.style.setProperty('--color-accent', c.accent);
  root.style.setProperty('--primary', c.primary);
  root.style.setProperty('--background', c.background);
  root.style.setProperty('--card', c.surface);
  root.style.setProperty('--font-family', "'" + (theme.fontStyle || 'Barlow') + "', sans-serif");
  root.style.setProperty('--color-text', '#f0f0f0');
  root.style.setProperty('--color-text-muted', '#a3a3a3');
  root.style.setProperty('--foreground', '#f0f0f0');
  if (panel === 'admin') {
    var isLight = function (hex) {
      var raw = String(hex || '').replace('#', '');
      if (raw.length !== 6) return false;
      return (parseInt(raw.slice(0, 2), 16) * 299 + parseInt(raw.slice(2, 4), 16) * 587 + parseInt(raw.slice(4, 6), 16) * 114) / 1000 > 160;
    };
    var light = isLight(c.background);
    var border = light ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.08)';
    root.style.setProperty('--color-text', light ? '#0f172a' : '#f0f0f0');
    root.style.setProperty('--color-text-muted', light ? '#64748b' : '#a3a3a3');
    root.style.setProperty('--foreground', light ? '#0f172a' : '#f0f0f0');
    root.style.setProperty('--muted-foreground', light ? '#64748b' : '#a3a3a3');
    root.style.setProperty('--border', border);
    root.style.setProperty('--color-border', border);
    root.style.setProperty('--primary-foreground', isLight(c.primary) ? '#10130b' : '#ffffff');
    root.style.setProperty('color-scheme', light ? 'light' : 'dark');
    root.dataset.adminPrimary = isLight(c.primary) ? 'light' : 'dark';
  }

  root.dataset.panel = panel;
  root.dataset.theme = theme.themeMode || 'dark';
})();
