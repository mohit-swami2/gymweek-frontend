import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { HINT_TTL_MS, clearPendingHint, expandCollection, isSafeMoment, readHint, shouldCheck, writeHint } from '../src/modules/gamification/celebrationGate.js';
import { DESIGN_KEYS, getDesign, parsePath, resolveDesignKey } from '../src/modules/gamification/trophyDesigns.js';
import { getEffects } from '../src/modules/gamification/effects.js';
import { TROPHY_CATALOG } from '../src/modules/gamification/trophyCatalog.js';

const root = path.resolve(decodeURIComponent(new URL('..', import.meta.url).pathname));
const mod = path.join(root, 'src/modules/gamification');
const read = (f) => fs.readFileSync(path.join(mod, f), 'utf8');

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
const doc = (present = [], extra = {}) => ({
  visibilityState: 'visible',
  activeElement: { tagName: 'BODY' },
  querySelector: (sel) => (present.some((p) => sel.includes(p)) ? {} : null),
  ...extra,
});

test('API is only checked when a trophy may be waiting', () => {
  const s = memory();
  assert.equal(shouldCheck(readHint(s, 'u1'), 1), true);
  writeHint(s, 'u1', { currentStreak: 4, nextThreshold: 7, pendingCelebrations: [] });
  const hint = readHint(s, 'u1');
  assert.equal(shouldCheck(hint, 4), false);
  assert.equal(shouldCheck(hint, 6), false);
  assert.equal(shouldCheck(hint, 7), true);
  assert.equal(shouldCheck(hint, undefined), true);
  assert.equal(readHint(s, 'u2'), null);
  assert.equal(readHint(s, 'u1', Date.now() + HINT_TTL_MS + 1000), null);

  writeHint(s, 'u1', { currentStreak: 7, nextThreshold: 14, pendingCelebrations: [{}] });
  assert.equal(shouldCheck(readHint(s, 'u1'), 7), true);
  clearPendingHint(s, 'u1');
  assert.equal(shouldCheck(readHint(s, 'u1'), 7), false);
  writeHint(s, 'u1', { currentStreak: 400, nextThreshold: null });
  assert.equal(shouldCheck(readHint(s, 'u1'), 401), false);
  assert.equal(readHint(null, 'u1'), null);
});

test('compact responses expand into the full collection', () => {
  const catalog = [{ key: 'a', threshold: 3 }, { key: 'b', threshold: 10, artwork: 'x' }];
  const c = expandCollection(catalog, { unlocked: { a: '2026-01-01' }, progress: { currentStreak: 5, level: 1 } });
  assert.equal(c.current.key, 'a');
  assert.equal(c.current.animation, 'a');
  assert.equal(c.next.artwork, 'x');
  assert.deepEqual(c.next.progress, { current: 5, target: 10, remaining: 5, percent: 50 });
  assert.equal(expandCollection(catalog, { unlocked: {}, progress: { currentStreak: 0, level: 0 } }).current, null);
});

test('celebrations wait for a safe moment', () => {
  assert.equal(isSafeMoment(doc(), 'dashboard'), true);
  assert.equal(isSafeMoment(doc(['[role="dialog"]']), 'dashboard'), false);
  assert.equal(isSafeMoment(doc(['[data-gw-loading]']), 'dashboard'), false);
  assert.equal(isSafeMoment(doc([], { visibilityState: 'hidden' }), 'dashboard'), false);
  assert.equal(isSafeMoment(doc([], { activeElement: { tagName: 'INPUT' } }), 'profile'), false);
  assert.equal(isSafeMoment(doc(), 'planner'), false);
  assert.equal(isSafeMoment(doc(), 'log'), false, 'active workout');
  assert.equal(isSafeMoment(doc(), 'log', { justFinished: true }), false);
  assert.equal(isSafeMoment(doc(['.workout-log__complete']), 'log', { justFinished: true }), true);
});

test('markers used to detect finished workouts still exist', () => {
  const src = (f) => fs.readFileSync(path.join(root, 'src/modules/workout-logger', f), 'utf8');
  assert.match(src('LiveWorkoutLog.jsx'), /workout-log__complete/);
  assert.match(src('LiveWorkoutLog.jsx'), /workout-log__empty--done/);
  assert.match(src('BulkWorkoutLog.jsx'), /"bulk-log">\s*<ComparisonPanel/);
  assert.match(src('ComparisonPanel.jsx'), /comparison-panel/);
});

test('every trophy has unique art, a distinct reveal and valid animations', () => {
  assert.equal(DESIGN_KEYS.length, 10);
  const reveals = new Set();
  const art = new Set();
  const check = (name) => {
    const raw = read(`animations/${name}.json`);
    assert.ok(raw.length < 100 * 1024, `${name} is too large`);
    const json = JSON.parse(raw);
    assert.ok(json.layers.length > 0 && json.op > 0);
    assert.doesNotMatch(raw, /"x":"/, 'no expressions');
  };
  for (const key of DESIGN_KEYS) {
    const d = getDesign(key);
    for (const s of d.shapes) {
      assert.doesNotMatch(s.d, /NaN|undefined|e-/);
      assert.equal(parsePath(s.d)[0][0], 'M');
    }
    art.add(d.shapes.map((s) => s.d).join());
    const fx = getEffects({ artwork: key, rarity: d.rarity });
    reveals.add(fx.reveal);
    const t = fx.timeline;
    assert.ok(t.trophy < t.glow && t.glow < t.title && t.title < t.count && t.count < t.finale);
    check(fx.animation);
    check(fx.celebration);
  }
  assert.equal(art.size, 10);
  assert.equal(reveals.size, 10);
  assert.equal(resolveDesignKey('future-trophy', 'mythic'), 'mythic-trophy');
  assert.equal(resolveDesignKey('future-trophy', 'unknown'), DESIGN_KEYS[0]);
});

test('the module and its animations are lazy loaded', () => {
  const entry = read('index.jsx');
  assert.doesNotMatch(entry, /^import .*(TrophyCollection|CelebrationWatcher|UnlockPopup|lottie|trophyDesigns)/m);
  assert.match(entry, /lazy\(/);
  assert.match(read('animationLoader.js'), /import\.meta\.glob/);
  assert.match(read('gamification.css'), /prefers-reduced-motion/);
  const layout = fs.readFileSync(path.join(root, 'src/modules/user-dashboard/UserDashboardLayout.jsx'), 'utf8');
  assert.ok(layout.indexOf("'/dashboard/trophies'") < layout.indexOf("'/dashboard'"), 'trophies route is matched first');
});

test('every trophy has a short unlock video and a showcase entry', () => {
  assert.deepEqual(TROPHY_CATALOG.map((t) => t.key), DESIGN_KEYS);
  for (const t of TROPHY_CATALOG) {
    assert.equal(t.rarity, getDesign(t.key).rarity);
    const video = fs.readFileSync(path.join(mod, 'videos', `${t.key}.mp4`));
    assert.equal(video.toString('latin1', 4, 8), 'ftyp');
    assert.ok(video.length < 1.5 * 1024 * 1024, `${t.key} video is too large`);
  }
  const entry = read('showcaseEntry.jsx');
  assert.doesNotMatch(entry, /^import .*(TrophyShowcase|trophyDesigns|TrophyVideo)/m);
  assert.match(entry, /lazy\(/);
});
