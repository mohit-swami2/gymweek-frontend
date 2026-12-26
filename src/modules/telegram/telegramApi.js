import { API_BASE_URL } from '../../config/api.js';
import { __gwTrackRequest } from '../../common/utils/buttonLoading.js';

export const telegramWebApp = () => window.Telegram?.WebApp;

const pendingWellness = new Map();

export function tgApi(path, options = {}) {
  return __gwTrackRequest(() => executeTelegram(path, options));
}

async function executeTelegram(path, options = {}) {
  const { method = 'GET', mini = false, blob = false } = options;
  if (method !== 'GET') {
    pendingWellness.clear();
    try {
      return await requestTelegram(path, options);
    } finally {
      pendingWellness.clear();
    }
  }
  if (!['/wellness', '/status', '/checkins'].includes(path) || blob) return requestTelegram(path, options);
  const identity = mini ? telegramWebApp()?.initData || '' : localStorage.getItem('gymweek_user_token') || '';
  const key = JSON.stringify([path, mini, identity]);
  let pending = pendingWellness.get(key);
  if (!pending) {
    pending = requestTelegram(path, options).finally(() => {
      if (pendingWellness.get(key) === pending) pendingWellness.delete(key);
    });
    pendingWellness.set(key, pending);
  }
  const result = await pending;
  return typeof structuredClone === 'function' ? structuredClone(result) : result;
}

async function requestTelegram(path, { method = 'GET', body, mini = false, blob = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (mini) {
    headers['X-Telegram-Init-Data'] = telegramWebApp()?.initData || '';
  } else {
    const token = localStorage.getItem('gymweek_user_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  try {
    headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch { /* Use server default timezone. */ }

  const res = await fetch(`${API_BASE_URL}/api/telegram${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (blob && res.ok) return res.blob();
  let data;
  try { data = await res.json(); } catch { data = {}; }
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data.data ?? [];
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
