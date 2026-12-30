import { adminApi, apiRequest, notifyUnauthorized } from './client.js';
import { __gwTrackRequest } from '../utils/buttonLoading.js';

const crud = (basePath) => ({
  list: (params) => adminApi.get(basePath, { params }),
  get: (id) => adminApi.get(`${basePath}/${id}`),
  create: (data) => adminApi.post(basePath, data),
  update: (id, data) => adminApi.patch(`${basePath}/${id}`, data),
  remove: (id) => adminApi.delete(`${basePath}/${id}`),
});

export const usersApi = crud('/users');
export const testimonialsApi = crud('/cms/testimonials');
export const emailTemplatesApi = crud('/cms/email-templates');
export const termsApi = crud('/cms/terms');
export const privacyApi = crud('/cms/privacy');
export const sectionsApi = {
  ...crud('/cms/sections'),
  update: (id, data) => adminApi.patch(`/cms/sections/id/${id}`, data),
  remove: (id) => adminApi.delete(`/cms/sections/id/${id}`),
  upsertByKey: (key, data) => adminApi.put(`/cms/sections/${key}`, data),
};

export const exercisesApi = {
  ...crud('/exercises'),
  getMuscleGroups: () => adminApi.get('/exercises/muscle-groups'),
};

export const dashboardApi = {
  getStats: () => adminApi.get('/dashboard/stats'),
  exportReport: () => adminApi.get('/dashboard/export'),
};

export const uploadAdminFile = (file, folder = 'admin') =>
  __gwTrackRequest(() => performAdminUpload(file, folder));

const performAdminUpload = async (file, folder = 'admin') => {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  const { status, body } = await apiRequest({ method: 'POST', path: '/api/admin/upload', data: form });
  if (status === 401) notifyUnauthorized('admin');
  if (status < 200 || status >= 300) throw new Error(body?.message || 'Upload failed');
  return body.data?.[0];
};
