import axios from 'axios';
import { API_BASE_URL, ADMIN_API_BASE, WEBSITE_API_BASE } from '../../config/api.js';
import { __gwTrackRequest } from '../utils/buttonLoading.js';

const parseResponse = (body) => ({
  data: body.data ?? [],
  message: body.message,
  meta: {
    page: body.page,
    total: body.total,
    limit: body.limit,
    totalPages: body.totalPages,
    sort: body.sort,
  },
});

const createClient = (baseURL, tokenKey) => {
  const client = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });

  client.interceptors.request.use((config) => {
    const token = localStorage.getItem(tokenKey);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(
    (res) => {
      if (res.status === 304) {
        return Promise.reject(new Error('Received a cached (304) response with no data. Please refresh the page.'));
      }
      if (res.config.responseType === 'blob') return res.data;
      return parseResponse(res.data);
    },
    (error) => {
      const err = new Error(error.response?.data?.message || error.message);
      err.status = error.response?.status;
      return Promise.reject(err);
    }
  );

  // Share only simultaneous identical reads. Completed responses are never cached.
  const pending = new Map();
  const originalGet = client.get.bind(client);
  const clone = (value) => (typeof structuredClone === 'function' ? structuredClone(value) : value);

  client.get = (url, config = {}) => {
    if (config.responseType || config.signal || config.cancelToken
        || url.includes('/quotes/random') || url.includes('/plans/week')) {
      return originalGet(url, config);
    }
    const token = localStorage.getItem(tokenKey) || '';
    const key = JSON.stringify([token, url, config.params || null, config.headers || null]);
    let request = pending.get(key);
    if (!request) {
      request = originalGet(url, config).finally(() => {
        if (pending.get(key) === request) pending.delete(key);
      });
      pending.set(key, request);
    }
    return request.then(clone);
  };

  for (const method of ['post', 'put', 'patch', 'delete']) {
    const original = client[method].bind(client);
    client[method] = async (...args) => {
      pending.clear();
      try {
        return await original(...args);
      } finally {
        pending.clear();
      }
    };
  }

  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    const execute = client[method].bind(client);
    client[method] = (...args) => __gwTrackRequest(() => execute(...args));
  }

  return client;
};

const API_BASE = API_BASE_URL;

export const websiteApi = createClient(WEBSITE_API_BASE, 'gymweek_user_token');
export const adminApi = createClient(ADMIN_API_BASE, 'gymweek_admin_token');

// Legacy alias
export const apiClient = websiteApi;
