import axios, { AxiosError } from 'axios';
import { API_BASE_URL, ADMIN_API_BASE, WEBSITE_API_BASE } from '../../config/api.js';
import { __gwTrackRequest } from '../utils/buttonLoading.js';

/* Sessions live in HttpOnly cookies. This header opts in and doubles as CSRF protection. */
export const AUTH_HEADERS = { 'X-Auth-Mode': 'cookie' };

const BATCH_WINDOW_MS = 12;
const BATCH_MAX = 12;
const BATCHABLE = /^\/api\/(website|telegram|admin)\/[A-Za-z0-9/_-]+(\?[^\s#]*)?$/;
const NOT_BATCHABLE = /^\/api\/(telegram\/(cron|webhook)|admin\/dashboard\/export)|\/pdf(\?|$)|[?&]format=pdf/;
const REQUEST_TIMEOUT = 60000;

const clone = (value) => (typeof structuredClone === 'function' ? structuredClone(value) : value);

let timezone = '';
try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* server default */ }

/* ---------- session events ---------- */

const listeners = new Set();
export const onSessionExpired = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const notifyUnauthorized = (kind) => listeners.forEach((fn) => fn(kind));

/* ---------- cache ---------- */

const cache = new Map(); // key -> { promise, expires, settled }
const writes = new Map();
let generation = 0;

export const clearApiCache = () => {
  generation += 1;
  cache.clear();
};

/** How long a completed read may be reused. Any write clears every entry. */
const ttlFor = (path) => {
  if (/\/quotes\/random|\/dashboard\/export|\/plans\/week\?.*create=true/.test(path)) return 0;
  if (/\/telegram\/status/.test(path)) return 2000;
  if (/\/exercises\/muscle-groups|\/export\/themes|\/cms\/|\/settings\/themes/.test(path)) return 5 * 60000;
  if (/\/api\/website\/exercises\?/.test(path)) return 2 * 60000;
  if (/\/checkins\/streak|\/dashboard\/stats/.test(path)) return 60000;
  return 10000;
};

/** Stores data that arrived inside another response, so it is not fetched again. */
export const primeCache = (path, body) => {
  cache.set(path, { promise: Promise.resolve({ status: 200, body }), expires: Date.now() + ttlFor(path), settled: true });
};

export const invalidateCache = (prefix = '') => {
  for (const key of cache.keys()) if (key.startsWith(prefix)) cache.delete(key);
};

/* ---------- transport ---------- */

const http = axios.create({ withCredentials: true, timeout: REQUEST_TIMEOUT, validateStatus: () => true });

const BOOTSTRAP_PATH = '/api/website/bootstrap';
const transport = async (base, { method = 'GET', path, data, headers = {}, responseType, credentials = true }) => {
  const res = await http.request({
    method,
    url: `${base}${path}`,
    data,
    responseType,
    withCredentials: credentials,
    headers: {
      ...(data !== undefined && !(data instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(credentials ? AUTH_HEADERS : {}),
      ...(timezone ? { 'X-Timezone': timezone } : {}),
      ...headers,
    },
  });
  return { status: res.status, body: res.data, proxy: res.headers?.['x-gw-api-proxy'] };
};

/*
 * Prefer the same-origin /api proxy so the session cookie is first-party.
 * Hosts without that proxy keep calling the API directly.
 */
const upstream = API_BASE_URL ? new URL(API_BASE_URL).origin : '';
const needsRoute = import.meta.env.PROD && Boolean(upstream) && typeof window !== 'undefined' && upstream !== window.location.origin;
let route = needsRoute ? null : Promise.resolve(API_BASE_URL);
let probed = null;

const isProxied = ({ status, body, proxy }) => (proxy
  ? proxy === upstream
  : status === 200 && body?.success === true && Array.isArray(body.data));

const resolveRoute = () => {
  route ||= transport('', { path: BOOTSTRAP_PATH }).then((res) => {
    if (!isProxied(res)) return API_BASE_URL;
    probed = res;
    return '';
  }, (err) => {
    route = null;
    throw err;
  });
  return route;
};

const send = async (req) => {
  const base = await resolveRoute();
  let res = probed;
  probed = null;
  if (!res || req.path !== BOOTSTRAP_PATH) res = await transport(base, req);
  return { status: res.status, body: res.body };
};

/* ---------- batching ---------- */

const queues = new Map();
let batchSupported = true;

const flush = async (groupKey) => {
  const group = queues.get(groupKey);
  queues.delete(groupKey);
  const direct = (item) => send(item.req).then(item.resolve, item.reject);
  if (group.items.length === 1 || !batchSupported) {
    group.items.forEach(direct);
    return;
  }
  for (let i = 0; i < group.items.length; i += BATCH_MAX) {
    const chunk = group.items.slice(i, i + BATCH_MAX);
    if (chunk.length === 1) { direct(chunk[0]); continue; }
    send({
      method: 'POST',
      path: '/api/batch',
      data: { requests: chunk.map((item) => item.req.path) },
      headers: group.headers,
      credentials: group.credentials,
    }).then(({ status, body }) => {
      const results = body?.data;
      if (status === 200 && Array.isArray(results) && results.length === chunk.length) {
        chunk.forEach((item, n) => item.resolve(results[n]));
      } else if (status === 404 || status === 400) {
        if (status === 404) batchSupported = false;
        chunk.forEach(direct);
      } else {
        chunk.forEach((item) => item.resolve({ status, body }));
      }
    }, (err) => chunk.forEach((item) => item.reject(err)));
  }
};

const batchedGet = (req) => {
  if (!batchSupported || req.path.length > 4000 || !BATCHABLE.test(req.path) || NOT_BATCHABLE.test(req.path)) return send(req);
  const groupKey = JSON.stringify([req.headers || {}, req.credentials !== false]);
  let group = queues.get(groupKey);
  if (!group) {
    group = { items: [], headers: req.headers || {}, credentials: req.credentials !== false };
    queues.set(groupKey, group);
    setTimeout(() => flush(groupKey), BATCH_WINDOW_MS);
  }
  return new Promise((resolve, reject) => group.items.push({ req, resolve, reject }));
};

const isOk = (status) => status >= 200 && status < 300;

/** Shared entry point: dedupes identical calls, reuses fresh reads and batches parallel reads. */
export const apiRequest = async (req) => {
  const method = (req.method || 'GET').toUpperCase();
  const scope = req.headers ? `${JSON.stringify(req.headers)}|` : '';

  if (method === 'GET') {
    if (req.responseType) return send({ ...req, method });
    const key = scope + req.path;
    let entry = cache.get(key);
    if (entry?.settled && (req.fresh || entry.expires <= Date.now())) entry = null;
    if (!entry) {
      const started = generation;
      entry = { expires: Infinity, settled: false };
      const current = entry;
      entry.promise = batchedGet({ ...req, method }).then((res) => {
        const ttl = ttlFor(req.path);
        current.settled = true;
        current.expires = Date.now() + ttl;
        if ((!isOk(res.status) || !ttl || started !== generation) && cache.get(key) === current) cache.delete(key);
        return res;
      }, (err) => {
        if (cache.get(key) === current) cache.delete(key);
        throw err;
      });
      cache.set(key, entry);
    }
    return clone(await entry.promise);
  }

  const dedupe = !(req.data instanceof FormData);
  const key = dedupe ? `${scope}${method} ${req.path} ${JSON.stringify(req.data ?? null)}` : null;
  let pending = dedupe ? writes.get(key) : null;
  if (!pending) {
    clearApiCache();
    pending = send({ ...req, method }).finally(() => {
      clearApiCache();
      if (dedupe) writes.delete(key);
    });
    if (dedupe) writes.set(key, pending);
  }
  return clone(await pending);
};

/* ---------- axios-compatible clients ---------- */

const parseResponse = (body) => ({
  data: body.data ?? [],
  message: body.message,
  meta: {
    page: body.page,
    total: body.total,
    limit: body.limit,
    totalPages: body.totalPages,
    sort: body.sort,
    counts: body.counts,
    extra: body.extra,
  },
});

const adapter = async (config) => {
  const uri = axios.getUri(config);
  const path = API_BASE_URL && uri.startsWith(API_BASE_URL) ? uri.slice(API_BASE_URL.length) : uri;
  const { status, body } = await apiRequest({
    method: config.method,
    path,
    data: config.data,
    responseType: config.responseType === 'blob' ? 'blob' : undefined,
    fresh: config.fresh,
  });
  const response = { data: body, status, statusText: '', headers: {}, config };
  if (isOk(status)) return response;
  throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_REQUEST, config, null, response);
};

const createClient = (baseURL, kind) => {
  const client = axios.create({ baseURL, adapter, headers: { 'Content-Type': 'application/json' } });

  client.interceptors.response.use(
    (res) => (res.config.responseType === 'blob' ? res.data : parseResponse(res.data)),
    async (error) => {
      let body = error.response?.data;
      if (typeof Blob !== 'undefined' && body instanceof Blob) {
        try { body = JSON.parse(await body.text()); } catch { body = null; }
      }
      const err = new Error(body?.message || error.message);
      err.status = error.response?.status;
      if (err.status === 401 && !/\/auth\/(login|register|logout|reset-password)/.test(error.config?.url || '')) {
        notifyUnauthorized(kind);
      }
      return Promise.reject(err);
    },
  );

  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    const execute = client[method].bind(client);
    client[method] = (...args) => __gwTrackRequest(() => execute(...args));
  }
  return client;
};

export const websiteApi = createClient(WEBSITE_API_BASE, 'user');
export const adminApi = createClient(ADMIN_API_BASE, 'admin');

// Legacy alias
export const apiClient = websiteApi;

/* ---------- startup ---------- */

let bootstrapPromise = null;

/** One request on app start for themes and both sessions. */
export const loadBootstrap = () => {
  if (!bootstrapPromise) {
    bootstrapPromise = apiRequest({ path: BOOTSTRAP_PATH }).then(({ status, body }) => {
      if (!isOk(status)) throw new Error(body?.message || 'Could not reach the server');
      return body.data?.[0] || {};
    });
    bootstrapPromise.catch(() => {});
  }
  return bootstrapPromise;
};
