import { apiRequest } from '../../common/api/client.js';
import { expandCollection, writeHint } from './celebrationGate.js';

const BASE = '/api/website/gamification';
const CACHE_MS = 60000;
const CATALOG_KEY = 'gymweek_trophy_catalog';

// Uses the low-level client so background checks never affect the session or button loaders.
const request = (path, opts = {}) => apiRequest({ path: `${BASE}${path}`, ...opts }).then(({ status, body }) => {
  const data = body?.data?.[0];
  if (status < 200 || status >= 300 || !data) {
    throw Object.assign(new Error(body?.message || 'Trophies are unavailable right now'), { status });
  }
  return data;
});

const listeners = new Set();
let cache = null; // { userId, data, at }

export const storage = () => {
  try { return window.localStorage; } catch { return null; }
};

export const onProgress = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const publish = (userId, progress) => {
  if (typeof progress?.unlockedCount !== 'number') throw new Error('Unexpected trophy response');
  writeHint(storage(), userId, progress);
  listeners.forEach((fn) => fn(progress, userId));
  return progress;
};

export const fetchProgress = (userId) => request('/progress', { fresh: true }).then((p) => {
  if (cache?.userId === userId && (cache.data.progress.currentStreak !== p.currentStreak || cache.data.progress.unlockedCount !== p.unlockedCount)) cache = null;
  return publish(userId, p);
});

export const cachedCollection = (userId) => (cache?.userId === userId ? cache.data : null);

// Trophy definitions are the same for everyone, so they are kept between visits.
let catalogCache = null;
const readCatalog = () => {
  if (catalogCache) return catalogCache;
  try {
    const saved = JSON.parse(storage().getItem(CATALOG_KEY));
    if (/^[a-f0-9]{12}$/.test(saved?.version) && Array.isArray(saved.items)) catalogCache = saved;
  } catch { /* Fetch it again. */ }
  return catalogCache;
};
const saveCatalog = (version, items) => {
  catalogCache = { version, items };
  try { storage().setItem(CATALOG_KEY, JSON.stringify(catalogCache)); } catch { /* Storage unavailable. */ }
};

let inflight = null;

export const fetchCollection = (userId, { force = false } = {}) => {
  if (!force && cache?.userId === userId && Date.now() - cache.at < CACHE_MS) return Promise.resolve(cache.data);
  if (!force && inflight?.userId === userId) return inflight.promise;
  const known = readCatalog();
  const path = known ? `/achievements?catalog=${known.version}` : '/achievements';
  const promise = request(path, { fresh: force }).then((res) => {
    if (Array.isArray(res.catalog)) saveCatalog(res.catalogVersion, res.catalog);
    const items = res.catalog || (known?.version === res.catalogVersion ? known.items : null);
    if (!items) throw new Error('Unexpected trophy response');
    const data = expandCollection(items, res);
    cache = { userId, data, at: Date.now() };
    publish(userId, res.progress);
    return data;
  }).finally(() => { if (inflight?.promise === promise) inflight = null; });
  inflight = { userId, promise };
  return promise;
};

export const invalidateCollection = () => { if (cache) cache.at = 0; };

export const claimCelebration = (key) => request(`/celebrations/${encodeURIComponent(key)}/claim`, { method: 'POST' })
  .then((r) => r.claimed === true);
