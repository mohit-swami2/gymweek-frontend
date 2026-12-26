import { API_BASE_URL } from '../../config/api.js';

export const telegramWebApp = () => window.Telegram?.WebApp;

export async function tgApi(path, { method = 'GET', body, mini = false, blob = false } = {}) {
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
