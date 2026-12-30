/**
 * Builds the Lottie files in src/modules/gamification/animations from the
 * vector designs. Run: node scripts/generate-trophy-animations.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESIGN_KEYS, getDesign, parsePath } from '../src/modules/gamification/trophyDesigns.js';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/modules/gamification/animations');
fs.mkdirSync(outDir, { recursive: true });

const FR = 30;
const LOOP = 120;
const SIZE = 400;
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const rgb = (hex) => [1, 3, 5].map((i) => r2(parseInt(hex.slice(i, i + 2), 16) / 255));

const st = (k) => ({ a: 0, k });
const EASE = { o: { x: [0.4], y: [0] }, i: { x: [0.3], y: [1] } };
const LIN = { o: { x: [0], y: [0] }, i: { x: [1], y: [1] } };
const OUT = { o: { x: [0.1], y: [0.7] }, i: { x: [0.3], y: [1] } };
const anim = (frames, ease = EASE) => ({
  a: 1,
  k: frames.map(([t, v], idx) => ({ t: Math.round(t), s: [].concat(v).map(r1), ...(idx < frames.length - 1 ? ease : {}) })),
});
const val = (v) => (v && v.a !== undefined ? v : st(v));

const tr = ({ a = [0, 0], p = [0, 0], s = [100, 100], r = 0, o = 100 } = {}) => ({
  ty: 'tr', a: val(a), p: val(p), s: val(s), r: val(r), o: val(o), sk: st(0), sa: st(0),
});
const group = (items, t) => ({ ty: 'gr', it: [...items, tr(t)] });

const toShape = (d) => {
  const v = []; const i = []; const o = [];
  let closed = false;
  for (const [c, ...n] of parsePath(d)) {
    if (c === 'M' || c === 'L') { v.push([n[0], n[1]]); i.push([0, 0]); o.push([0, 0]); }
    else if (c === 'C') {
      const [px, py] = v[v.length - 1];
      o[o.length - 1] = [r1(n[0] - px), r1(n[1] - py)];
      v.push([n[4], n[5]]); i.push([r1(n[2] - n[4]), r1(n[3] - n[5])]); o.push([0, 0]);
    } else closed = true;
  }
  const last = v.length - 1;
  if (closed && last > 0 && v[0][0] === v[last][0] && v[0][1] === v[last][1]) {
    i[0] = i[last]; v.pop(); i.pop(); o.pop();
  }
  return { ty: 'sh', ks: st({ c: closed, v: v.map((p) => p.map(r1)), i, o }) };
};

const bbox = (d) => {
  const xs = []; const ys = [];
  for (const [, ...n] of parsePath(d)) for (let k = 0; k < n.length; k += 2) { xs.push(n[k]); ys.push(n[k + 1]); }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(r1);
};

const fill = (c, o = 100) => ({ ty: 'fl', c: st([...rgb(c), 1]), o: val(o), r: 1 });
const stroke = (c, w, o = 100) => ({ ty: 'st', c: st([...rgb(c), 1]), o: val(o), w: val(w), lc: 2, lj: 2 });
const grad = (stops, s, e, o = 100) => ({
  ty: 'gf', o: val(o), r: 1, t: 1, s: st(s), e: st(e),
  g: { p: stops.length, k: st(stops.flatMap((c, idx) => [r2(idx / (stops.length - 1)), ...rgb(c)])) },
});
const radial = (c, r, alpha = 0.8, o = 100) => ({
  ty: 'gf', o: val(o), r: 1, t: 2, s: st([0, 0]), e: st([r, 0]),
  g: { p: 2, k: st([0, ...rgb(c), 1, ...rgb(c), 0, alpha, 1, 0]) },
});
const ellipse = (w, h = w, p = [0, 0]) => ({ ty: 'el', p: st(p), s: val([w, h]) });
const polyShape = (pts) => ({ ty: 'sh', ks: st({ c: true, v: pts.map((p) => p.map(r1)), i: pts.map(() => [0, 0]), o: pts.map(() => [0, 0]) }) });
const starShape = (n, outer, inner) => polyShape(Array.from({ length: n * 2 }, (_, k) => {
  const a = (k * Math.PI) / n - Math.PI / 2; const r = k % 2 ? inner : outer;
  return [Math.cos(a) * r, Math.sin(a) * r];
}));
const trim = (e, s = 0) => ({ ty: 'tm', s: val(s), e: val(e), o: st(0), m: 1 });

const comp = (op, layers, size = SIZE) => ({
  v: '5.7.4', fr: FR, ip: 0, op, w: size, h: size, assets: [],
  layers: layers.slice().reverse().map((l, idx) => ({
    ddd: 0, ind: idx + 1, ty: 4, sr: 1, ao: 0, ip: l.ip ?? 0, op: l.op ?? op, st: 0, bm: 0,
    ks: { a: val(l.a ?? [0, 0]), p: val(l.p ?? [size / 2, size / 2]), s: val(l.s ?? [100, 100]), r: val(l.r ?? 0), o: val(l.o ?? 100) },
    shapes: l.shapes.slice().reverse(),
  })),
});

let seed = 1;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

/* ---------- trophy body ---------- */

const paint = (s) => {
  const items = [toShape(s.d)];
  const o = Math.round((s.op ?? 1) * 100);
  if (s.stroke) items.push(stroke(s.stroke, s.w || 1, o));
  if (Array.isArray(s.fill)) {
    const [x0, y0, x1, y1] = bbox(s.d);
    items.push(s.dir === 'v' ? grad(s.fill, [x0, y0], [x0, y1], o) : grad(s.fill, [x0, y0], [x1, y0], o));
  } else if (s.fill) items.push(fill(s.fill, o));
  return items;
};

const wave = (period, amp, phase = 0, fn = (v) => v) => {
  const frames = [];
  const steps = Math.round(LOOP / (period / 2));
  for (let k = 0; k <= steps; k += 1) {
    const sign = ((k + phase) % 2 ? -1 : 1) * (k % steps === 0 ? (phase % 2 ? -1 : 1) : 1);
    frames.push([(k * LOOP) / steps, fn(sign * amp)]);
  }
  return anim(frames);
};

const partMotion = (s) => {
  const pivot = s.pivot ? s.pivot.map(r1) : null;
  switch (s.part) {
    case 'flame': return { a: pivot, p: pivot, s: wave(40, 1, 0, (v) => [100 - v * 3, 100 + v * 5]), r: wave(60, 1.5) };
    case 'flame2': return { a: pivot, p: pivot, s: wave(30, 1, 1, (v) => [100 - v * 5, 100 + v * 8]), r: wave(40, 3, 1) };
    case 'flame3': return { a: pivot, p: pivot, s: wave(24, 1, 0, (v) => [100 - v * 6, 100 + v * 10]) };
    case 'wingL': return { a: pivot, p: pivot, r: wave(60, 5) };
    case 'wingR': return { a: pivot, p: pivot, r: wave(60, -5) };
    case 'halo': return { a: pivot, p: pivot, r: anim([[0, 0], [LOOP, 60]], LIN) };
    case 'shine': return { o: anim([[0, 60], [30, 100], [60, 60], [LOOP, 60]]) };
    case 'gem': return { o: anim([[0, 100], [50, 100], [62, 70], [76, 100], [LOOP, 100]]) };
    default: return {};
  }
};

const body = (design, extra = {}) => {
  const groups = [];
  let run = [];
  const flush = () => {
    if (run.length) groups.push(group(run.reverse()));
    run = [];
  };
  for (const s of design.shapes) {
    if (s.part) { flush(); groups.push(group(paint(s), partMotion(s))); } else run.push(group(paint(s)));
  }
  flush();
  return { a: [120, 140], p: anim([[0, [200, 204]], [60, [200, 194]], [LOOP, [200, 204]]]), s: [112, 112], shapes: groups, ...extra };
};

/* ---------- effects ---------- */

const glow = (c, r = 190, alpha = 0.55, pulse = 10) => ({
  shapes: [group([ellipse(r * 2), radial(c, r, alpha)])],
  s: anim([[0, [100, 100]], [60, [100 + pulse, 100 + pulse]], [LOOP, [100, 100]]]),
});

const sparkle = (x, y, size, t, c = '#ffffff', len = 30) => group([starShape(4, size, size * 0.22), fill(c)], {
  p: [x, y],
  s: anim([[t, [0, 0]], [t + len / 2, [100, 100]], [t + len, [0, 0]]]),
  r: anim([[t, 0], [t + len, 90]], LIN),
});
const sparkles = (n, c, size = 12, spread = [90, 310]) => ({
  p: [0, 0],
  shapes: Array.from({ length: n }, (_, k) => sparkle(r1(rnd(...spread)), r1(rnd(70, 320)), r1(rnd(size * 0.6, size * 1.3)), Math.round((k / n) * (LOOP - 30)), k % 2 ? c : '#ffffff')),
});

const embers = (n, colors, { size = 4, rise = 220, drift = 30, shape = 'dot', from = 330, spread = 110 } = {}) => ({
  p: [0, 0],
  shapes: Array.from({ length: n }, (_, k) => {
    const len = 60;
    const t = Math.round((k / n) * (LOOP - len));
    const x = rnd(200 - spread, 200 + spread); const y = from + rnd(-20, 20);
    const z = r1(rnd(size * 0.6, size * 1.4));
    const geo = shape === 'shard' ? polyShape([[0, -z * 2], [z, 0], [0, z * 2], [-z, 0]])
      : shape === 'leaf' ? toShape(`M0 ${-z * 2}C${z * 1.6} ${-z} ${z * 1.6} ${z} 0 ${z * 2}C${-z * 1.6} ${z} ${-z * 1.6} ${-z} 0 ${-z * 2}Z`)
        : ellipse(z * 2);
    return group([geo, fill(colors[k % colors.length])], {
      p: anim([[t, [x, y]], [t + len, [x + rnd(-drift, drift), y - rise]]], LIN),
      o: anim([[t, 0], [t + 12, 100], [t + len - 15, 80], [t + len, 0]], LIN),
      r: shape === 'dot' ? 0 : anim([[t, 0], [t + len, rnd(120, 300)]], LIN),
    });
  }),
});

const rays = (n, c, len = 200, width = 0.08, alpha = 0.35, turn = 1) => ({
  shapes: [group([...Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    return polyShape([[0, 0], [Math.cos(a - width) * len, Math.sin(a - width) * len], [Math.cos(a + width) * len, Math.sin(a + width) * len]]);
  }), radial(c, len, alpha)])],
  r: anim([[0, 0], [LOOP, (360 / n) * turn]], LIN),
});

const ring = (r, c, w, { arcs = 2, span = 25, turn = 360, o = 80, squash = 100, tilt = 0 } = {}) => ({
  s: [100, squash], r: tilt,
  shapes: [group(Array.from({ length: arcs }, (_, k) => group([ellipse(r * 2), trim(span), stroke(c, w, o)], { r: (k * 360) / arcs })), {
    r: anim([[0, 0], [LOOP, turn]], LIN),
  })],
});

const orbit = (n, r, c, size = 6, turn = 360, squash = 100) => ({
  s: [100, squash],
  shapes: [group(Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    return group([starShape(4, size * 1.8, size * 0.5), fill(c)], { p: [r1(Math.cos(a) * r), r1(Math.sin(a) * r)] });
  }), { r: anim([[0, 0], [LOOP, turn]], LIN) })],
});

const pulse = (c, t, from = 80, to = 190, w = 4, len = 50) => ({
  shapes: [group([{ ty: 'el', p: st([0, 0]), s: anim([[t, [from * 2, from * 2]], [t + len, [to * 2, to * 2]]], OUT) }, stroke(c, w)])],
  o: anim([[t, 0], [t + 4, 80], [t + len, 0]], LIN),
});

const FX = {
  bronze: (d) => [[glow(d.glow, 160, 0.35, 6)], [embers(7, ['#ffb36b', '#ff8a3d'], { size: 3, rise: 160, from: 200, spread: 50 })]],
  silver: (d) => [[glow(d.glow, 175, 0.4), ring(160, '#e8f1ff', 3, { arcs: 2, span: 22, turn: 180 })], [embers(8, ['#ffffff', '#cfe0ff'], { size: 3, rise: 200 }), sparkles(3, d.color, 10)]],
  gold: (d) => [[glow(d.glow, 190, 0.5), rays(12, '#ffd35c', 200, 0.09, 0.55)], [sparkles(8, '#ffe27a', 14)]],
  crystal: (d) => [[glow(d.glow, 185, 0.5), pulse('#d9c2ff', 10), pulse('#9fd8ff', 65)], [embers(10, ['#e6d6ff', '#a8dcff', '#c9a7ff'], { size: 4, shape: 'shard', rise: 240 }), sparkles(4, '#e6d6ff')]],
  ruby: (d) => [[glow(d.glow, 190, 0.6, 16), pulse('#ff4d6d', 0, 90, 195, 6, 40), pulse('#ff8a5c', 60, 90, 195, 6, 40)], [embers(16, ['#ff4d5e', '#ff9a5c', '#ffd0a0'], { size: 4, rise: 280, drift: 60 })]],
  sapphire: (d) => [[glow(d.glow, 190, 0.55), ring(165, '#6fb0ff', 4, { arcs: 3, span: 20, turn: 240 }), ring(180, '#cfe6ff', 2, { arcs: 4, span: 10, turn: -180 })], [orbit(4, 165, '#bfe0ff', 6, 180), sparkles(5, '#8fc4ff')]],
  emerald: (d) => [[glow(d.glow, 190, 0.5), rays(8, '#5dffa8', 200, 0.14, 0.4, -1), pulse('#6dffb8', 20, 100, 195, 3)], [embers(12, ['#6dffb8', '#ffd76a', '#16b874'], { size: 4, shape: 'leaf', rise: 260, drift: 70 }), sparkles(5, '#b6ffd9')]],
  diamond: (d) => [[glow(d.glow, 195, 0.6), rays(16, '#a8e6ff', 200, 0.04, 0.7), embers(10, ['#4cc9ff', '#8fe3ff'], { size: 5, shape: 'shard', rise: 260, spread: 170 })], [embers(10, ['#ffffff', '#bfeeff'], { size: 3, shape: 'shard', rise: 280, spread: 150 }), sparkles(10, '#bfeeff', 16)]],
  crown: (d) => [[glow(d.glow, 195, 0.6), rays(18, '#ffc94d', 200, 0.06, 0.6), rays(9, '#ff6a8a', 190, 0.1, 0.3, -1), pulse('#ffd76a', 30)], [orbit(6, 170, '#ffe08a', 6, 120), embers(12, ['#ffd76a', '#ff9d1c'], { size: 3.5, rise: 280, spread: 150 }), sparkles(8, '#ffe08a', 15)]],
  mythic: (d) => [[glow('#c04dff', 200, 0.7, 12), glow('#ff5fc8', 150, 0.6, -10), glow('#4de8ff', 110, 0.5, 14), rays(20, '#ffd76a', 200, 0.04, 0.6), rays(10, '#ff5fc8', 200, 0.1, 0.4, -1), pulse('#7df9ff', 0), pulse('#ff5fc8', 60)],
    [ring(175, '#7df9ff', 3, { arcs: 3, span: 18, turn: 240, squash: 40, tilt: -20 }), ring(175, '#ff8fe0', 3, { arcs: 3, span: 18, turn: -240, squash: 40, tilt: 20 }), orbit(5, 180, '#ffe08a', 7, 144), embers(12, ['#7df9ff', '#ff8fe0', '#ffe08a', '#c79bff'], { size: 4, shape: 'shard', rise: 300, spread: 170, drift: 60 }), sparkles(10, '#ffe08a', 16)]],
};

/* ---------- celebrations ---------- */

const burst = (n, colors, { t = 0, dist = 260, size = 7, len = 50, gravity = 80, kind = 'confetti', origin = [300, 280] } = {}) => ({
  p: origin,
  shapes: Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + rnd(-0.2, 0.2);
    const dd = dist * rnd(0.5, 1.1);
    const x = Math.cos(a) * dd; const y = Math.sin(a) * dd;
    const z = r1(rnd(size * 0.6, size * 1.3));
    const c = colors[k % colors.length];
    const end = t + Math.round(len * rnd(0.75, 1));
    const geo = kind === 'confetti' ? { ty: 'rc', p: st([0, 0]), s: st([z * 1.6, z]), r: st(1) }
      : kind === 'star' ? starShape(4, z * 1.8, z * 0.5)
        : kind === 'shard' ? polyShape([[0, -z * 2], [z, 0], [0, z * 2], [-z, 0]]) : ellipse(z * 1.6);
    return group([geo, fill(c)], {
      p: anim([[t, [0, 0]], [t + Math.round(len * 0.4), [x * 0.8, y * 0.8 - 20]], [end, [x, y + gravity]]], OUT),
      r: anim([[t, rnd(0, 180)], [end, rnd(300, 720)]], LIN),
      o: anim([[t, 0], [t + 2, 100], [end - 15, 100], [end, 0]], LIN),
    });
  }),
});

const shock = (c, t, to = 290, w = 8, len = 28) => ({ ...pulse(c, t, 60, to, w, len), p: [300, 280] });
const firework = (x, y, t, colors) => [burst(10, colors, { t, dist: 90, size: 4, len: 36, gravity: 30, kind: 'dot', origin: [x, y] }), { ...pulse(colors[0], t, 5, 80, 3, 20), p: [x, y] }];

const CELEBRATIONS = {
  spark: [60, [burst(18, ['#ffb36b', '#ffd98a', '#ffffff'], { dist: 220, size: 5, kind: 'dot', gravity: 40 })]],
  shimmer: [60, [shock('#e8f1ff', 0, 260, 4), burst(22, ['#ffffff', '#cfe0ff', '#9fb8d9'], { kind: 'star', size: 6, gravity: 50 })]],
  gold: [70, [shock('#ffd35c', 0), burst(36, ['#ffd35c', '#fff0a0', '#f5a623', '#ffffff'])]],
  prism: [70, [shock('#c9a7ff', 0), shock('#8fdcff', 8, 280, 4), burst(36, ['#c9a7ff', '#8fdcff', '#ff8fe0', '#ffffff', '#6dffb8', '#ff4d6d'], { kind: 'shard', size: 6 })]],
  grand: [80, [shock('#ffe08a', 0, 300, 10), shock('#8fe3ff', 8, 300, 5), burst(34, ['#ffe08a', '#8fe3ff', '#ffffff', '#ff9d1c'], { dist: 290 }), burst(10, ['#ffffff', '#bfeeff'], { t: 6, kind: 'star', dist: 240, size: 8 }), ...firework(130, 140, 18, ['#ffe08a', '#ffffff']), ...firework(470, 160, 28, ['#8fe3ff', '#ffffff'])]],
  mythic: [100, [shock('#ff5fc8', 0, 300, 12), shock('#7df9ff', 8, 300, 8), shock('#ffd76a', 16, 300, 5), burst(40, ['#ff5fc8', '#7df9ff', '#ffd76a', '#b46bff', '#ffffff'], { dist: 300, len: 64 }), burst(12, ['#ffffff', '#ffe08a'], { t: 8, kind: 'star', dist: 260, size: 9 }),
    ...firework(120, 130, 14, ['#ff5fc8', '#ffffff']), ...firework(480, 130, 24, ['#7df9ff', '#ffffff']), ...firework(140, 420, 36, ['#ffd76a', '#ffffff']), ...firework(460, 420, 46, ['#b46bff', '#ffffff'])]],
};

const write = (name, data) => {
  const json = JSON.stringify(data);
  fs.writeFileSync(path.join(outDir, `${name}.json`), json);
  console.log(`${name}.json ${(json.length / 1024).toFixed(1)} KB`);
};

DESIGN_KEYS.forEach((key, idx) => {
  seed = 101 + idx * 977;
  const d = getDesign(key);
  const [back, front] = FX[d.fx](d);
  write(key, comp(LOOP, [...back, body(d), ...front]));
});
for (const [name, [op, layers]] of Object.entries(CELEBRATIONS)) write(`celebrate-${name}`, comp(op, layers, 600));
