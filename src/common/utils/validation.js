import { toast } from 'sonner';
import { safeUrl } from './sanitize.js';

/** Every validator returns an error message, or '' when the value is valid. */

export const LIMITS = {
  email: 254,
  loginPassword: 128,
  passwordMin: 8,
  passwordMax: 72,
  nameMin: 2,
  nameMax: 50,
  contactNameMax: 80,
  subject: 150,
  messageMin: 10,
  messageMax: 5000,
  displayName: 50,
  weight: 2000,
  reps: 10000,
  restSeconds: 3600,
  setNote: 500,
  note: 2000,
  focus: 200,
  templateName: 100,
  duration: 1440,
  checkInNote: 1000,
  skipReason: 500,
  quote: 500,
  author: 120,
  exerciseName: 120,
  instructions: 10000,
  title: 200,
  cmsHtml: 200000,
  search: 100,
  url: 2048,
  slug: 120,
  sets: 50,
  imageBytes: 5 * 1024 * 1024,
};

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MOODS = ['terrible', 'bad', 'ok', 'good', 'great'];
export const SET_TYPES = ['warmup', 'normal', 'dropset', 'failure'];
export const CONTENT_STATUSES = ['draft', 'published', 'archived'];
export const DATE_MIN = '2000-01-01';
export const DATE_MAX = '2100-12-31';
export const NEW_PASSWORD_PLACEHOLDER = 'Min 8 characters, 1 letter & 1 number';

const isEmpty = (value) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
const str = (value) => (value === undefined || value === null ? '' : String(value));

/** First error in a (possibly nested) list. */
export const firstError = (...errors) => errors.flat(Infinity).find(Boolean) || '';

/** Toasts the first error. Returns true when everything is valid. */
export function checkAll(...errors) {
  const error = firstError(...errors);
  if (error) {
    toast.error(error);
    return false;
  }
  return true;
}

// Generic validators

export function validateText(value, label, { min = 0, max = Infinity, required = false } = {}) {
  const raw = str(value);
  const trimmed = raw.trim();
  if (!trimmed && (required || min > 0)) return `${label} is required`;
  if (trimmed.length < min) return `${label} must be at least ${min} characters`;
  if (raw.length > max) return `${label} must be at most ${max} characters`;
  return '';
}

export function validateNumber(value, label, { min = -Infinity, max = Infinity, required = false, integer = false } = {}) {
  if (isEmpty(value)) return required ? `${label} is required` : '';
  const n = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(n)) return `${label} must be a number`;
  if (integer && !Number.isInteger(n)) return `${label} must be a whole number`;
  if (n < min || n > max) return `${label} must be between ${min} and ${max}`;
  return '';
}

export function validateOption(value, options, label, { required = true } = {}) {
  if (isEmpty(value)) return required ? `${label} is required` : '';
  return options.includes(value) ? '' : `Select a valid ${label.toLowerCase()}`;
}

export function validateBoolean(value, label) {
  return value === undefined || value === null || typeof value === 'boolean' ? '' : `${label} must be on or off`;
}

export function validateUrl(value, label = 'URL', { required = false } = {}) {
  if (isEmpty(value)) return required ? `${label} is required` : '';
  return validateText(value, label, { max: LIMITS.url })
    || (safeUrl(str(value)) ? '' : `${label} must start with https://, http://, mailto:, tel:, / or #`);
}

/** Media references: http(s) URLs or relative storage paths. */
export function validateMediaUrl(value, label = 'URL') {
  if (isEmpty(value)) return '';
  const url = str(value).trim();
  const error = validateText(url, label, { max: LIMITS.url });
  if (error) return error;
  const invalid = `${label} must be an http(s) URL or a file path`;
  if (/[\u0000-\u001f<>"'`\\]/.test(url) || url.startsWith('//')) return invalid;
  if (/^https?:\/\//i.test(url)) return !/\s/.test(url) && safeUrl(url) ? '' : invalid;
  return /^[a-z][a-z0-9+.-]*:/i.test(url) || url.split('/').includes('..') ? invalid : '';
}

export function validateSlug(value, label = 'Slug', { required = false } = {}) {
  return validateText(value, label, { max: LIMITS.slug, required })
    || (/^[A-Za-z0-9_-]*$/.test(str(value).trim()) ? '' : `${label} can only contain letters, numbers, - and _`);
}

export function validateDate(value, label = 'Date', { required = false } = {}) {
  if (isEmpty(value)) return required ? `${label} is required` : '';
  const text = str(value);
  const date = new Date(`${text}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    return `${label} is not a valid date`;
  }
  return text < DATE_MIN || text > DATE_MAX ? `${label} is out of range` : '';
}

export function validateTime(value, label = 'Time') {
  if (isEmpty(value)) return `${label} is required`;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(str(value)) ? '' : `${label} must be a valid time, for example 08:30`;
}

export function validateTimezone(value) {
  if (isEmpty(value)) return 'Timezone is required';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: str(value) });
    return '';
  } catch {
    return 'Select a valid timezone';
  }
}

export const validateSearch = (value) => validateText(value, 'Search', { max: LIMITS.search });

// Helpers for live and autosaved inputs (no toasts)

export const limitSearch = (value) => str(value).slice(0, LIMITS.search);

export const clampNumber = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

/** Keeps an in-progress input string when valid, otherwise returns the clamped value. */
export function clampInput(value, min, max, { integer = false } = {}) {
  if (value === '') return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const clamped = Math.min(max, Math.max(min, integer ? Math.round(n) : n));
  return clamped === n ? value : String(clamped);
}

// Auth

// Same pattern the backend (zod) uses.
const EMAIL_RE = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;

export function validateEmail(value) {
  const email = str(value).trim();
  if (!email) return 'Email is required';
  if (email.length > LIMITS.email) return `Email must be at most ${LIMITS.email} characters`;
  return EMAIL_RE.test(email) ? '' : 'Enter a valid email address';
}

export function validateLoginPassword(value) {
  const password = str(value);
  if (!password) return 'Password is required';
  return password.length > LIMITS.loginPassword ? `Password must be at most ${LIMITS.loginPassword} characters` : '';
}

export function validateNewPassword(value) {
  const password = str(value);
  if (!password) return 'Password is required';
  if (password.length < LIMITS.passwordMin) return `Password must be at least ${LIMITS.passwordMin} characters`;
  if (password.length > LIMITS.passwordMax) return `Password must be at most ${LIMITS.passwordMax} characters`;
  if (new TextEncoder().encode(password).length > LIMITS.passwordMax) return 'Password is too long';
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return 'Password must include at least one letter and one number';
  return '';
}

/** Replaces outdated CMS copy such as "Password (min 6 chars)". */
export function newPasswordPlaceholder(cmsValue, fallback = NEW_PASSWORD_PLACEHOLDER) {
  const text = str(cmsValue);
  return !text.trim() || /(^|\D)6(\D|$)|\bsix\b/i.test(text) ? fallback : text;
}

export function validateName(value, label = 'Name', max = LIMITS.nameMax) {
  return validateText(value, label, { min: LIMITS.nameMin, max })
    || (/[<>]/.test(str(value)) ? `${label} cannot contain < or >` : '');
}

// Contact and profile

export const validateContactForm = (form) => [
  validateName(form.name, 'Name', LIMITS.contactNameMax),
  validateEmail(form.email),
  validateText(form.subject, 'Subject', { max: LIMITS.subject }),
  validateText(form.message, 'Message', { min: LIMITS.messageMin, max: LIMITS.messageMax }),
];

export const PROFILE_RANGES = {
  age: { min: 10, max: 120 },
  height: { min: 50, max: 300 },
  weight: { min: 20, max: 500 },
};

export const validateProfile = (form) => [
  validateName(form.name),
  validateText(form.displayName, 'Display name', { max: LIMITS.displayName }),
  validateNumber(form.age, 'Age', PROFILE_RANGES.age),
  validateNumber(form.height, 'Height', PROFILE_RANGES.height),
  validateNumber(form.weight, 'Weight', PROFILE_RANGES.weight),
];

// Workouts and plans

export const validateWeight = (v, label = 'Weight') => validateNumber(v, label, { min: 0, max: LIMITS.weight });
export const validateReps = (v, label = 'Reps', integer = false) => validateNumber(v, label, { min: 0, max: LIMITS.reps, integer });
export const validateRest = (v, label = 'Rest seconds') => validateNumber(v, label, { min: 0, max: LIMITS.restSeconds });
export const validateSetNote = (v, label = 'Set note') => validateText(v, label, { max: LIMITS.setNote });
export const validateNote = (v, label = 'Note') => validateText(v, label, { max: LIMITS.note });
export const validateFocus = (v, label = 'Focus') => validateText(v, label, { max: LIMITS.focus });
export const validateTemplateName = (v) => validateText(v, 'Template name', { max: LIMITS.templateName, required: true });
export const validateDuration = (v, integer = false) => validateNumber(v, 'Duration', { min: 1, max: LIMITS.duration, integer });
export const validateRpe = (v, label = 'RPE') => validateNumber(v, label, { min: 1, max: 10 });
export const validateMood = (v) => validateOption(v, MOODS, 'Mood', { required: false });

export const validatePlanDays = (days = []) => firstError(days.map((day) => {
  const where = day.dayOfWeek ? `${day.dayOfWeek[0].toUpperCase()}${day.dayOfWeek.slice(1)}: ` : '';
  return firstError(
    validateFocus(day.focus, `${where}Focus`),
    validateNumber(day.primarySets, `${where}Sets`, { min: 0, max: LIMITS.sets, integer: true }),
    validateNumber(day.secondarySets, `${where}Sets`, { min: 0, max: LIMITS.sets, integer: true }),
    (day.plannedExercises || []).map((ex, i) => {
      const at = `${where}Exercise ${i + 1}`;
      return firstError(
        validateRest(ex.restSeconds, `${at} rest seconds`),
        validateNote(ex.notes, `${at} notes`),
        (ex.sets?.length || 0) > LIMITS.sets ? `${at} can have at most ${LIMITS.sets} sets` : '',
        (ex.sets || []).map((set, j) => firstError(
          validateWeight(set.targetWeight, `${at}, set ${j + 1} weight`),
          validateReps(set.targetReps, `${at}, set ${j + 1} reps`),
        )),
      );
    }),
  );
}));

const clampField = (obj, key, min, max, integer = false) => {
  if (isEmpty(obj[key])) return;
  const n = Number(obj[key]);
  obj[key] = Number.isFinite(n) ? clampNumber(integer ? Math.round(n) : n, min, max) : min;
};

const cutField = (obj, key, max) => {
  if (typeof obj[key] === 'string' && obj[key].length > max) obj[key] = obj[key].slice(0, max);
};

/** Returns a copy of exercise logs forced into the accepted ranges, for autosave. */
export function clampExerciseLogs(logs, { integerReps = false } = {}) {
  if (!Array.isArray(logs)) return logs;
  return logs.map((log) => {
    const ex = { ...log };
    cutField(ex, 'note', LIMITS.note);
    cutField(ex, 'plannedNotes', LIMITS.note);
    clampField(ex, 'restSeconds', 0, LIMITS.restSeconds);
    if (Array.isArray(ex.setLogs)) {
      ex.setLogs = ex.setLogs.map((item) => {
        const set = { ...item };
        clampField(set, 'targetWeight', 0, LIMITS.weight);
        clampField(set, 'actualWeight', 0, LIMITS.weight);
        clampField(set, 'targetReps', 0, LIMITS.reps);
        clampField(set, 'actualReps', 0, LIMITS.reps, integerReps);
        clampField(set, 'rpe', 1, 10);
        cutField(set, 'note', LIMITS.setNote);
        return set;
      });
    }
    return ex;
  });
}

// Telegram

export const validateCheckInNote = (v) => validateText(v, 'Check-in note', { max: LIMITS.checkInNote });
export const validateSkipReason = (v) => validateText(v, 'Skip reason', { max: LIMITS.skipReason });

// Admin

export const validateTitle = (v, label = 'Title', required = true) => validateText(v, label, { max: LIMITS.title, required });
export const validateCmsHtml = (v, label = 'Content', required = true) => validateText(v, label, { max: LIMITS.cmsHtml, required });

export function validateHexColor(value, label = 'Color') {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(str(value)) ? '' : `${label} must be a valid hex color`;
}

export function validateFontName(value) {
  const font = str(value);
  if (!font.trim()) return 'Font name is required';
  if (font.trim().length > 60) return 'Font name must be at most 60 characters';
  return /^[A-Za-z0-9 -]+$/.test(font) ? '' : 'Font name can only contain letters, numbers, spaces and hyphens';
}

export function validateImageFile(file) {
  if (!file) return 'Choose an image to upload';
  if (!IMAGE_TYPES.includes(file.type)) return 'Only JPEG, PNG, WebP or GIF images are allowed';
  if (file.size > LIMITS.imageBytes) return 'Image must be 5MB or smaller';
  return '';
}
