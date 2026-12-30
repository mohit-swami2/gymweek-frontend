import { apiRequest, notifyUnauthorized } from '../../common/api/client.js';
import { __gwTrackRequest } from '../../common/utils/buttonLoading.js';

export const telegramWebApp = () => window.Telegram?.WebApp;

export function tgApi(path, options = {}) {
  return __gwTrackRequest(() => requestTelegram(path, options));
}

async function requestTelegram(path, { method = 'GET', body, mini = false, blob = false, fresh = false } = {}) {
  const { status, body: data } = await apiRequest({
    method,
    path: `/api/telegram${path}`,
    data: body,
    fresh,
    ...(blob ? { responseType: 'blob' } : {}),
    ...(mini ? { credentials: false, headers: { 'X-Telegram-Init-Data': telegramWebApp()?.initData || '' } } : {}),
  });
  if (status >= 200 && status < 300) return blob ? data : (data?.data ?? []);
  let payload = data;
  if (blob && payload instanceof Blob) {
    try { payload = JSON.parse(await payload.text()); } catch { payload = {}; }
  }
  if (status === 401 && !mini) notifyUnauthorized('user');
  const err = new Error(payload?.message || `Request failed (${status})`);
  err.status = status;
  throw err;
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
