/**
 * Vector designs for every trophy on a 240 x 280 canvas. The same shapes drive
 * the SVG artwork and the generated Lottie files
 * (node scripts/generate-trophy-animations.mjs).
 *
 * Paths use absolute M, L, C and Z commands only.
 */

const r1 = (n) => Math.round(n * 10) / 10;

export const parsePath = (d) => {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+/g);
  const out = [];
  let i = 0;
  const take = (n) => tokens.slice(i, (i += n)).map(Number);
  while (i < tokens.length) {
    const c = tokens[i++];
    out.push([c, ...(c === 'Z' ? [] : take(c === 'C' ? 6 : 2))]);
  }
  return out;
};

const mapPath = (d, fn) => parsePath(d).map(([c, ...n]) => {
  const pts = [];
  for (let i = 0; i < n.length; i += 2) pts.push(fn(n[i], n[i + 1]).map(r1).join(' '));
  return c + pts.join(' ');
}).join('');

const mirror = (d) => mapPath(d, (x, y) => [240 - x, y]);
const place = (d, cx, cy, s = 1, sy = s) => mapPath(d, (x, y) => [cx + x * s, cy + y * sy]);
const poly = (...pts) => `M${pts.map((p) => p.map(r1).join(' ')).join('L')}Z`;

const circle = (cx, cy, r, ry = r) => {
  const k = 0.5523;
  const a = r * k; const b = ry * k;
  return `M${cx} ${cy - ry}C${cx + a} ${cy - ry} ${cx + r} ${cy - b} ${cx + r} ${cy}C${cx + r} ${cy + b} ${cx + a} ${cy + ry} ${cx} ${cy + ry}C${cx - a} ${cy + ry} ${cx - r} ${cy + b} ${cx - r} ${cy}C${cx - r} ${cy - b} ${cx - a} ${cy - ry} ${cx} ${cy - ry}Z`
    .replace(/-?\d+\.\d+/g, (n) => r1(+n));
};

const rect = (x, y, w, h, r = 0) => (r
  ? `M${x + r} ${y}L${x + w - r} ${y}C${x + w - r * 0.4} ${y} ${x + w} ${y + r * 0.4} ${x + w} ${y + r}L${x + w} ${y + h - r}C${x + w} ${y + h - r * 0.4} ${x + w - r * 0.4} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}C${x + r * 0.4} ${y + h} ${x} ${y + h - r * 0.4} ${x} ${y + h - r}L${x} ${y + r}C${x} ${y + r * 0.4} ${x + r * 0.4} ${y} ${x + r} ${y}Z`
  : poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]));

const star = (cx, cy, outer, inner, n = 5, rot = -90) => poly(...Array.from({ length: n * 2 }, (_, i) => {
  const a = ((rot + (i * 180) / n) * Math.PI) / 180;
  const r = i % 2 ? inner : outer;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
}));

const ngon = (cx, cy, r, n, rot = -90, sy = 1) => poly(...Array.from({ length: n }, (_, i) => {
  const a = ((rot + (i * 360) / n) * Math.PI) / 180;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * sy];
}));

// Flame centred on x=0, running from y=-60 (tip) to y=50 (base).
const FLAME = 'M4 -60C10 -38 34 -26 34 6C34 32 18 50 0 50C-18 50 -34 34 -34 12C-34 -4 -26 -14 -20 -24C-18 -14 -14 -10 -10 -8C-12 -28 -6 -46 4 -60Z';
const FLAME_IN = 'M3 -22C8 -8 20 0 20 20C20 36 11 46 0 46C-11 46 -20 37 -20 24C-20 14 -14 8 -11 2C-10 8 -7 11 -4 12C-6 -2 -3 -12 3 -22Z';
const FLAME_CORE = 'M1 8C5 16 11 22 11 31C11 39 6 44 0 44C-6 44 -11 39 -11 32C-11 24 -3 18 1 8Z';

/* Shape helpers. fill: [c1, c2, ...] gradient or a single colour. */
const S = (d, fill, o = {}) => ({ d, fill, ...o });
const pair = (d, fill, o) => [S(d, fill, o), S(mirror(d), fill, o)];
const line = (d, stroke, w = 2, o = {}) => ({ d, stroke, w, open: true, ...o });

const flame = (cx, cy, s, [a, b, c], sy = s) => [
  S(place(FLAME, cx, cy, s, sy), [b, a], { dir: 'v', part: 'flame', pivot: [cx, cy + 50 * sy] }),
  S(place(FLAME_IN, cx, cy, s, sy), [c, b], { dir: 'v', part: 'flame2', pivot: [cx, cy + 46 * sy] }),
  S(place(FLAME_CORE, cx, cy, s, sy), ['#ffffff', c], { dir: 'v', part: 'flame3', pivot: [cx, cy + 44 * sy] }),
];

const metal = ([hi, mid, lo, deep]) => [lo, hi, mid, deep];

const base = (m, y = 232, w = 96, tiers = 2) => {
  const out = [];
  for (let i = 0; i < tiers; i += 1) {
    const tw = w - (tiers - 1 - i) * 22;
    out.push(S(rect(120 - tw / 2, y + i * 13, tw, 14, 3), metal(m), { stroke: m[3], w: 1 }));
  }
  out.push(S(rect(120 - w / 4, y + (tiers - 1) * 13 + 4, w / 2, 6, 2), m[3], { op: 0.55 }));
  return out;
};

const stem = (m, y1, y2, w = 9) => [
  S(`M${120 - w} ${y1}C${120 - w * 0.5} ${y1 + 14} ${120 - w * 0.6} ${y2 - 14} ${120 - w * 2.4} ${y2}L${120 + w * 2.4} ${y2}C${120 + w * 0.6} ${y2 - 14} ${120 + w * 0.5} ${y1 + 14} ${120 + w} ${y1}Z`, metal(m)),
  S(circle(120, (y1 + y2) / 2, w * 1.5, 6), metal(m), { stroke: m[3], w: 1 }),
];

const gem = (cx, cy, r, [hi, mid, lo], sy = 1.2) => {
  const T = [cx, cy - r * sy]; const R = [cx + r, cy]; const B = [cx, cy + r * sy]; const L = [cx - r, cy];
  const C = [cx, cy];
  const o = { part: 'gem' };
  return [
    S(poly(T, R, B, L), mid, o),
    S(poly(T, C, L), hi, o),
    S(poly(T, R, C), [hi, mid], o),
    S(poly(L, C, B), mid, o),
    S(poly(C, R, B), lo, o),
  ];
};

const leaf = (x, y, len, ang, fill) => {
  const a = (ang * Math.PI) / 180;
  const cos = Math.cos(a); const sin = Math.sin(a);
  const d = 'M0 0C8 -9 20 -8 28 0C20 8 8 9 0 0Z';
  const s = len / 28;
  return S(mapPath(d, (px, py) => [x + (px * cos - py * sin) * s, y + (px * sin + py * cos) * s]), fill);
};

const laurel = (cx, cy, r, n, fill, len = 24) => {
  const pt = (deg) => `${r1(cx + Math.cos((deg * Math.PI) / 180) * r)} ${r1(cy + Math.sin((deg * Math.PI) / 180) * r)}`;
  const branch = `M${Array.from({ length: 12 }, (_, i) => pt(105 + i * 11)).join('L')}`;
  const out = [line(branch, fill[1], 2.5), line(mirror(branch), fill[1], 2.5)];
  for (let i = 0; i < n; i += 1) {
    const ang = 112 + (i * 115) / n;
    const a = (ang * Math.PI) / 180;
    const l = leaf(cx + Math.cos(a) * r, cy + Math.sin(a) * r, len + 4 - i, ang + 68, fill);
    out.push(l, { ...l, d: mirror(l.d) });
  }
  return out;
};

const wing = (x, y, s, fill, edge, n = 4) => {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = 'M0 0C-20 -6 -44 -26 -58 -52C-40 -44 -18 -34 4 -22Z';
    const a = (-i * 24 * Math.PI) / 180;
    const k = s * (1 - i * 0.14);
    const p = mapPath(d, (px, py) => [x + (px * Math.cos(a) - py * Math.sin(a)) * k, y + (px * Math.sin(a) + py * Math.cos(a)) * k]);
    out.push(S(p, fill, { stroke: edge, w: 1, part: 'wingL', pivot: [x, y] }));
    out.push(S(mirror(p), fill, { stroke: edge, w: 1, part: 'wingR', pivot: [240 - x, y] }));
  }
  return out;
};

const shine = (d, op = 0.5) => S(d, '#ffffff', { op, part: 'shine' });

const GOLD = ['#fff3b0', '#f5c542', '#b97d14', '#6e4308'];
const SILVER = ['#ffffff', '#cfd8e3', '#8a97a8', '#4b5566'];
const BRONZE = ['#f6c49a', '#c97f45', '#8f4f24', '#55290f'];

const designs = {
  'bronze-flame': {
    rarity: 'common', color: '#e0915a', glow: '#ff8a3d', fx: 'bronze',
    shapes: () => [
      ...flame(120, 92, 1.05, ['#d9541e', '#ff9a3c', '#ffd98a']),
      ...stem(BRONZE, 190, 236, 11),
      S('M62 140L178 140C174 176 150 196 120 198C90 196 66 176 62 140Z', metal(BRONZE), { stroke: BRONZE[3], w: 1.5 }),
      S(rect(56, 130, 128, 16, 6), metal(BRONZE), { stroke: BRONZE[3], w: 1.5 }),
      line('M74 160C100 168 140 168 166 160', BRONZE[3], 3, { op: 0.6 }),
      ...[92, 120, 148].map((x, i) => S(circle(x, i === 1 ? 178 : 174, 4), BRONZE[0])),
      shine('M76 150L86 150C88 166 96 178 104 186C90 180 80 168 76 150Z', 0.35),
      ...base(BRONZE, 234, 92),
    ],
  },
  'silver-flame': {
    rarity: 'uncommon', color: '#cfd8e3', glow: '#b9d4ff', fx: 'silver',
    shapes: () => [
      ...laurel(120, 128, 74, 7, [SILVER[0], SILVER[2]]),
      S('M120 40L176 62L176 124C176 164 150 190 120 206C90 190 64 164 64 124L64 62Z', metal(SILVER), { stroke: SILVER[3], w: 2 }),
      S('M120 54L164 71L164 124C164 156 144 177 120 191C96 177 76 156 76 124L76 71Z', ['#3a4658', '#161c27'], { dir: 'v', stroke: SILVER[1], w: 1.5 }),
      ...flame(120, 122, 0.95, ['#7fa6d9', '#cfe3ff', '#ffffff']),
      shine('M80 74L118 59L118 70L80 110Z', 0.18),
      S(poly([108, 204], [132, 204], [140, 234], [100, 234]), metal(SILVER)),
      ...base(SILVER, 232, 100),
    ],
  },
  'golden-flame': {
    rarity: 'rare', color: '#f5c542', glow: '#ffc531', fx: 'gold',
    shapes: () => [
      ...flame(120, 70, 0.85, ['#ff6a1a', '#ffb52e', '#fff0a0']),
      ...pair('M70 122C36 116 34 150 50 166C60 176 74 180 88 180L88 170C76 170 66 166 60 158C50 146 52 130 72 132Z', metal(GOLD), { stroke: GOLD[3], w: 1.2 }),
      ...stem(GOLD, 196, 232, 10),
      S('M66 108L174 108C174 160 156 198 120 204C84 198 66 160 66 108Z', metal(GOLD), { stroke: GOLD[3], w: 1.5 }),
      S(rect(60, 100, 120, 14, 5), metal(GOLD), { stroke: GOLD[3], w: 1.5 }),
      S(star(120, 152, 22, 10), ['#fffbe0', '#e0a21c'], { dir: 'v', stroke: GOLD[3], w: 1.2, part: 'gem' }),
      shine('M78 120L90 120C90 146 94 166 102 182C88 170 80 148 78 120Z', 0.5),
      ...base(GOLD, 228, 108, 3),
    ],
  },
  'crystal-flame': {
    rarity: 'superior', color: '#c9a7ff', glow: '#b48cff', fx: 'crystal',
    shapes: () => {
      const shard = (x, y, w, h, lean, c) => {
        const tip = [x + lean, y - h]; const l = [x - w + lean * 0.7, y - h * 0.72]; const r = [x + w + lean * 0.7, y - h * 0.72];
        const m = [x + lean * 0.75, y - h * 0.66]; const bl = [x - w * 0.8, y]; const br = [x + w * 0.8, y];
        return [
          S(poly(tip, r, br, bl, l), c[1], { stroke: '#f3eaff', w: 1 }),
          S(poly(tip, m, [x, y], bl, l), [c[0], c[1]], { dir: 'v' }),
          S(poly(r, br, [x, y], m), [c[1], c[2]], { dir: 'v' }),
          S(poly(tip, m, l), '#ffffff', { op: 0.55, part: 'shine' }),
        ];
      };
      const c = ['#efe4ff', '#a77bf0', '#5b34a8'];
      const c2 = ['#e0fbff', '#8fc4f5', '#5a5fc0'];
      return [
        ...shard(84, 214, 14, 100, -40, c2), ...shard(156, 214, 14, 100, 40, c2),
        ...shard(98, 214, 18, 140, -22, c), ...shard(142, 214, 18, 140, 22, c),
        ...shard(120, 216, 30, 196, 0, ['#fbefff', '#c08cff', '#6a3cc0']),
        ...flame(120, 160, 0.62, ['#e05cff', '#f3b0ff', '#ffffff'], 0.8),
        S(poly([60, 214], [180, 214], [196, 232], [44, 232]), ['#d9c6ff', '#6c48b8'], { dir: 'v', stroke: '#efe4ff', w: 1 }),
        S(poly([44, 232], [196, 232], [180, 256], [60, 256]), ['#5b3a9e', '#2c1a57'], { dir: 'v', stroke: '#b99af5', w: 1 }),
        ...gem(120, 243, 8, ['#ffffff', '#c9a7ff', '#6a3cc0'], 1),
      ];
    },
  },
  'ruby-flame': {
    rarity: 'epic', color: '#ff4d6d', glow: '#ff2e55', fx: 'ruby',
    shapes: () => {
      const iron = ['#d7dbe2', '#8b929e', '#4a4f59', '#23262c'];
      const ruby = ['#ffb3c1', '#e8173f', '#7a0620'];
      return [
        ...flame(120, 74, 1.0, ['#c20f35', '#ff4d5e', '#ffc2a0']),
        ...pair('M74 118L30 96L44 140L84 176Z', metal(iron), { stroke: iron[3], w: 1.5 }),
        ...pair('M40 108L70 124L76 158L50 136Z', [ruby[1], ruby[2]], { dir: 'v' }),
        S(poly([106, 200], [134, 200], [146, 232], [94, 232]), metal(iron), { stroke: iron[3], w: 1.5 }),
        S(poly([66, 116], [174, 116], [164, 176], [120, 212], [76, 176]), metal(iron), { stroke: iron[3], w: 2 }),
        S(poly([60, 110], [180, 110], [174, 126], [66, 126]), metal(iron), { stroke: iron[3], w: 1.5 }),
        S(ngon(120, 160, 28, 6, 0), iron[3]),
        S(ngon(120, 160, 24, 6, 0), [ruby[1], ruby[2]], { dir: 'v', part: 'gem' }),
        S(ngon(120, 160, 13, 6, 0), [ruby[0], ruby[1]], { dir: 'v', part: 'gem' }),
        S(poly([108, 139], [120, 139], [113, 149], [100, 158], [96, 160]), '#ffffff', { op: 0.6, part: 'shine' }),
        ...base(iron, 230, 112, 2),
        S(rect(84, 247, 72, 6, 2), ruby[1]),
      ];
    },
  },
  'sapphire-flame': {
    rarity: 'heroic', color: '#4d8dff', glow: '#3d7bff', fx: 'sapphire',
    shapes: () => {
      const sap = ['#b8d6ff', '#2f6bff', '#0d2378'];
      const plat = ['#f4f8ff', '#b9c7dc', '#7183a0', '#34405a'];
      return [
        S(circle(120, 118, 84), ['#1d3fa8', '#08123a'], { dir: 'v', stroke: plat[1], w: 7 }),
        { d: circle(120, 118, 72), stroke: sap[1], w: 2, op: 0.8 },
        ...Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return S(circle(r1(120 + Math.cos(a) * 84), r1(118 + Math.sin(a) * 84), i % 3 ? 3 : 6), i % 3 ? plat[0] : sap[1], { stroke: plat[3], w: 1 });
        }),
        ...flame(120, 112, 1.05, ['#1f4fe0', '#4fa3ff', '#d6f1ff']),
        ...pair('M112 196L84 262L104 252L114 270L126 204Z', [sap[1], sap[2]], { dir: 'v', stroke: plat[1], w: 1.5 }),
        S(circle(120, 204, 22), metal(plat), { stroke: plat[3], w: 1.5 }),
        ...gem(120, 204, 14, sap, 1.1),
        shine('M62 92C70 68 90 52 112 48C94 60 78 76 70 100Z', 0.3),
      ];
    },
  },
  'emerald-flame': {
    rarity: 'exalted', color: '#34d399', glow: '#19e08f', fx: 'emerald',
    shapes: () => {
      const em = ['#b6ffd9', '#16b874', '#06543a'];
      const sword = (flip) => {
        const a = ((flip ? 38 : -38) * Math.PI) / 180;
        const t = (d) => mapPath(d, (x, y) => [120 + x * Math.cos(a) - y * Math.sin(a), 140 + x * Math.sin(a) + y * Math.cos(a)]);
        return [
          S(t(poly([0, -128], [9, -108], [8, 70], [-8, 70], [-9, -108])), metal(SILVER), { stroke: SILVER[3], w: 1 }),
          S(t(rect(-26, 68, 52, 10, 4)), metal(GOLD), { stroke: GOLD[3], w: 1 }),
          S(t(rect(-5, 78, 10, 30)), ['#6b4a2b', '#2e1d10']),
          S(t(circle(0, 112, 8)), em[1], { stroke: GOLD[1], w: 2 }),
        ];
      };
      return [
        ...sword(false), ...sword(true),
        S('M120 62L182 84C184 150 166 196 120 226C74 196 56 150 58 84Z', metal(GOLD), { stroke: GOLD[3], w: 2 }),
        S('M120 76L170 93C170 148 156 186 120 211C84 186 70 148 70 93Z', [em[1], em[2]], { dir: 'v' }),
        S('M120 76L120 211C84 186 70 148 70 93Z', '#ffffff', { op: 0.12 }),
        ...flame(120, 136, 0.95, ['#0f9e63', '#6dffb8', '#effff6']),
        ...gem(120, 66, 13, em),
        ...gem(120, 224, 11, em),
        ...pair(poly([56, 84], [66, 70], [76, 80]), GOLD[1], { stroke: GOLD[3], w: 1 }),
      ];
    },
  },
  'diamond-trophy': {
    rarity: 'legendary', color: '#8fe3ff', glow: '#4cc9ff', fx: 'diamond',
    shapes: () => {
      const plat = ['#ffffff', '#d5e6f5', '#8fa9c4', '#46607d'];
      const A = [78, 40]; const B = [162, 40]; const C = [200, 88]; const D = [40, 88]; const E = [120, 186];
      const g = [70, 100, 140, 170].map((x) => [x, 88]);
      const t = [100, 140].map((x) => [x, 40]);
      const f = (pts, fill, o = {}) => S(poly(...pts), fill, { stroke: '#eafaff', w: 0.8, ...o });
      return [
        ...pair('M62 128C30 120 22 92 30 70C36 96 50 108 72 112Z', metal(plat), { stroke: plat[3], w: 1 }),
        ...pair('M78 150C50 150 34 134 28 114C44 128 60 134 84 136Z', metal(plat), { stroke: plat[3], w: 1 }),
        ...stem(plat, 180, 228, 10),
        S(poly(A, B, C, E, D), '#5cc8f5', { stroke: '#eafaff', w: 3 }),
        f([A, t[0], g[0]], '#e6f9ff'), f([A, g[0], D], '#8fdcff'),
        f([t[0], t[1], [120, 88]], ['#ffffff', '#a8e6ff'], { dir: 'v', part: 'gem' }),
        f([t[0], [120, 88], g[0]], '#bfeeff'), f([t[1], g[3], [120, 88]], '#6ccdf7'),
        f([t[1], B, g[3]], '#a8e4ff'), f([B, C, g[3]], '#3aa6e6'),
        f([D, g[0], E], ['#a8e6ff', '#3a9fe0'], { dir: 'v' }),
        f([g[0], [120, 88], E], ['#f0fcff', '#62c4f2'], { dir: 'v' }),
        f([[120, 88], g[3], E], ['#7fd6fb', '#2a86d0'], { dir: 'v' }),
        f([g[3], C, E], ['#3aa6e6', '#1b5fae'], { dir: 'v' }),
        shine(poly([86, 50], [94, 50], [76, 84], [66, 84]), 0.8),
        S('M92 164L120 190L148 164L136 196L104 196Z', metal(plat), { stroke: plat[3], w: 1.2 }),
        ...gem(120, 210, 9, ['#ffffff', '#6ccdf7', '#1b5fae'], 1),
        ...base(plat, 226, 116, 3),
      ];
    },
  },
  'legendary-crown': {
    rarity: 'ascendant', color: '#ffb020', glow: '#ff9d1c', fx: 'crown',
    shapes: () => [
      ...laurel(120, 140, 96, 7, [GOLD[0], GOLD[2]], 24),
      S('M52 170C60 110 90 84 120 84C150 84 180 110 188 170Z', ['#c2185b', '#4a0624'], { dir: 'v' }),
      ...flame(120, 52, 0.55, ['#ff5a1a', '#ffb52e', '#fff3b0']),
      S('M44 104L84 140L120 82L156 140L196 104L182 190L58 190Z', metal(GOLD), { stroke: GOLD[3], w: 2 }),
      S('M60 128L86 152L120 104L154 152L180 128L172 180L68 180Z', [GOLD[1], GOLD[2]], { dir: 'v', op: 0.7 }),
      ...[[44, 100], [196, 100]].map(([x, y]) => S(circle(x, y, 10), [GOLD[0], GOLD[2]], { dir: 'v', stroke: GOLD[3], w: 1.5 })),
      ...gem(120, 82, 11, ['#ffc1d6', '#e0245e', '#7a0a30']),
      ...gem(120, 150, 16, ['#ffc1d6', '#e0245e', '#7a0a30']),
      ...gem(84, 164, 8, ['#c8f0ff', '#2f8bff', '#0d2378']),
      ...gem(156, 164, 8, ['#c8ffd9', '#16b874', '#06543a']),
      S(rect(52, 186, 136, 30, 7), metal(GOLD), { stroke: GOLD[3], w: 2 }),
      ...[76, 98, 120, 142, 164].map((x, i) => S(circle(x, 201, i === 2 ? 7 : 5), i % 2 ? '#fffaf0' : '#e0245e', { stroke: GOLD[3], w: 1 })),
      shine('M52 116L64 128L70 180L64 180Z', 0.45),
      S('M70 226C90 240 150 240 170 226L176 240C150 256 90 256 64 240Z', ['#c2185b', '#4a0624'], { dir: 'v', stroke: GOLD[1], w: 2 }),
    ],
  },
  'mythic-trophy': {
    rarity: 'mythic', color: '#ff6ad5', glow: '#c04dff', fx: 'mythic',
    shapes: () => {
      const prism = ['#7df9ff', '#b46bff', '#ff5fc8'];
      const obs = ['#8f7bd6', '#4a3a8c', '#241a52', '#120c2e'];
      return [
        { d: circle(120, 104, 70), stroke: '#ffd76a', w: 3, op: 0.9 },
        S(star(120, 104, 92, 60, 12), ['#ffd76a', '#ff5fc8'], { dir: 'v', op: 0.28, part: 'halo', pivot: [120, 104] }),
        ...wing(92, 150, 1.25, ['#ffffff', '#b46bff', '#5a2bd6'], '#e9d5ff', 5),
        ...flame(120, 78, 0.95, ['#7a2bff', '#ff5fc8', '#9ff8ff'], 1.05),
        ...stem(obs, 180, 226, 11),
        S('M74 122L166 122L158 160L120 192L82 160Z', prism, { stroke: '#ffd76a', w: 2.5 }),
        S('M74 122L120 122L120 192L82 160Z', '#ffffff', { op: 0.25 }),
        S(poly([66, 114], [174, 114], [166, 128], [74, 128]), metal(GOLD), { stroke: GOLD[3], w: 1.2 }),
        S(star(120, 152, 18, 8, 4), '#ffffff', { part: 'gem', stroke: '#7a2bff', w: 1 }),
        ...gem(120, 206, 10, ['#d6fdff', '#b46bff', '#5a2bd6'], 1),
        ...base(obs, 224, 124, 3),
        line('M72 224L168 224', '#ffd76a', 3),
        line('M60 250L180 250', '#ffd76a', 2),
      ];
    },
  },
};

const byRarity = Object.fromEntries(Object.entries(designs).map(([k, d]) => [d.rarity, k]));

export const DESIGN_KEYS = Object.keys(designs);
export const RARITY_ORDER = Object.values(designs).map((d) => d.rarity);

/** Falls back to the design of the same rarity for trophies added later. */
export const resolveDesignKey = (artwork, rarity) => (designs[artwork] ? artwork : byRarity[rarity] || DESIGN_KEYS[0]);

const built = new Map();
export const getDesign = (artwork, rarity) => {
  const key = resolveDesignKey(artwork, rarity);
  if (!built.has(key)) {
    const { shapes, ...rest } = designs[key];
    built.set(key, { key, ...rest, tier: DESIGN_KEYS.indexOf(key), shapes: shapes() });
  }
  return built.get(key);
};
