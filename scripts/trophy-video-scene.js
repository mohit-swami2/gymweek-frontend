/** Canvas scene rendered frame by frame into each trophy video. */
import { getDesign, parsePath } from '/designs.js';

export const W = 720;
export const H = 720;
export const DURATION = 5;

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const out3 = (p) => 1 - (1 - p) ** 3;
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const back = (p) => { const c = 1.7; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${clamp(a)})`;

const rng = (seed) => (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

const PALETTES = {
  bronze: ['#ffb36b', '#ff8a3d', '#ffd98a'],
  silver: ['#ffffff', '#cfe0ff', '#9fb8d9'],
  gold: ['#ffd35c', '#fff0a0', '#f5a623'],
  crystal: ['#c9a7ff', '#8fdcff', '#f0c8ff'],
  ruby: ['#ff4d5e', '#ff9a5c', '#ffd0a0'],
  sapphire: ['#6fb0ff', '#cfe6ff', '#2f6bff'],
  emerald: ['#6dffb8', '#ffd76a', '#16b874'],
  diamond: ['#8fe3ff', '#ffffff', '#4cc9ff'],
  crown: ['#ffd76a', '#ff9d1c', '#ff6a8a'],
  mythic: ['#ff5fc8', '#7df9ff', '#ffd76a', '#b46bff'],
};
const KIND = { bronze: 'dot', silver: 'star', gold: 'confetti', crystal: 'shard', ruby: 'dot', sapphire: 'star', emerald: 'leaf', diamond: 'shard', crown: 'confetti', mythic: 'confetti' };

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const bbox = (d) => {
  const xs = []; const ys = [];
  for (const [, ...n] of parsePath(d)) for (let k = 0; k < n.length; k += 2) { xs.push(n[k]); ys.push(n[k + 1]); }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

export function createScene(trophy) {
  const d = getDesign(trophy.key);
  const tier = d.tier / 9;
  const pal = PALETTES[d.fx];
  const kind = KIND[d.fx];
  const R = rng(977 + d.tier * 131);

  const shapes = d.shapes.map((s) => {
    let fill = s.fill;
    if (Array.isArray(fill)) {
      const [x0, y0, x1, y1] = bbox(s.d);
      fill = { stops: s.fill, g: s.dir === 'v' ? [x0, y0, x0, y1] : [x0, y0, x1, y0] };
    }
    return { ...s, path: new Path2D(s.d), paint: fill };
  });

  const S = 1.6; // sprite scale
  const sprite = canvas(240 * S * 1.3, 280 * S * 1.3);
  const sctx = sprite.getContext('2d');
  const sil = canvas(sprite.width, sprite.height);
  const silx = sil.getContext('2d');

  const drawSprite = (t) => {
    const c = sctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, sprite.width, sprite.height);
    c.setTransform(S, 0, 0, S, sprite.width / 2 - 120 * S, sprite.height / 2 - 140 * S);
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const s of shapes) {
      c.save();
      let alpha = s.op ?? 1;
      const [px, py] = s.pivot || [0, 0];
      const around = (fn) => { c.translate(px, py); fn(); c.translate(-px, -py); };
      if (s.part === 'flame') around(() => { c.rotate(Math.sin(t * 5) * 0.03); c.scale(1 - Math.sin(t * 9) * 0.03, 1 + Math.sin(t * 9) * 0.06); });
      if (s.part === 'flame2') around(() => { c.rotate(Math.sin(t * 7 + 1) * 0.05); c.scale(1 + Math.sin(t * 12) * 0.05, 1 + Math.sin(t * 11 + 2) * 0.1); });
      if (s.part === 'flame3') around(() => c.scale(1, 1 + Math.sin(t * 15) * 0.12));
      if (s.part === 'wingL') around(() => c.rotate(Math.sin(t * 3.5) * 0.1));
      if (s.part === 'wingR') around(() => c.rotate(-Math.sin(t * 3.5) * 0.1));
      if (s.part === 'halo') around(() => c.rotate(t * 0.4));
      if (s.part === 'shine') alpha *= 0.7 + 0.3 * Math.sin(t * 4);
      c.globalAlpha = alpha;
      if (s.paint) {
        if (typeof s.paint === 'string') c.fillStyle = s.paint;
        else {
          const g = c.createLinearGradient(...s.paint.g);
          s.paint.stops.forEach((col, i) => g.addColorStop(i / (s.paint.stops.length - 1), col));
          c.fillStyle = g;
        }
        c.fill(s.path);
      }
      if (s.stroke) { c.strokeStyle = s.stroke; c.lineWidth = s.w || 1; c.stroke(s.path); }
      c.restore();
    }
  };

  const tint = (color) => {
    silx.globalCompositeOperation = 'source-over';
    silx.clearRect(0, 0, sil.width, sil.height);
    silx.drawImage(sprite, 0, 0);
    silx.globalCompositeOperation = 'source-in';
    silx.fillStyle = color;
    silx.fillRect(0, 0, sil.width, sil.height);
    return sil;
  };

  const sweep = (p) => {
    if (p <= 0 || p >= 1) return;
    const c = sctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    const x = -200 + p * (sprite.width + 400);
    const g = c.createLinearGradient(x - 70, 0, x + 70, 50);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, sprite.width, sprite.height);
    c.globalCompositeOperation = 'source-over';
  };

  const ambient = Array.from({ length: Math.round(24 + tier * 60) }, (_, i) => ({ x: R(0, W), y: R(0, H), v: R(30, 110), z: R(1.5, 4.5), ph: R(0, TAU), c: pal[i % pal.length], spin: R(-3, 3) }));
  const burst = Array.from({ length: Math.round(36 + tier * 90) }, (_, i) => ({ a: R(0, TAU), v: R(250, 900), z: R(3, 8), c: pal[i % pal.length], spin: R(-10, 10), life: R(1.1, 2.2), k: d.fx === 'mythic' && i % 3 === 0 ? 'star' : kind }));
  const sparks = Array.from({ length: Math.round(5 + tier * 12) }, () => (() => { const a = R(0, TAU); const r = R(120, 240); return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.9, z: R(8, 20), ph: R(0, 3), per: R(1, 1.8) }; })());
  const motes = Array.from({ length: 50 }, () => ({ a: R(0, TAU), r: R(220, 460), o: R(0, 0.4) }));
  const cracks = Array.from({ length: 7 }, (_, i) => {
    let a = (i / 7) * TAU + R(-0.3, 0.3); let x = 0; let y = 0; const pts = [[0, 0]];
    for (let k = 0; k < 6; k += 1) { a += R(-0.5, 0.5); x += Math.cos(a) * 26; y += Math.sin(a) * 26; pts.push([x, y]); }
    return pts;
  });
  const fireworks = d.tier >= 7 ? Array.from({ length: d.tier - 5 }, (_, i) => ({ x: i % 2 ? R(520, 640) : R(80, 200), y: R(90, 300), t: 2.4 + i * 0.45, c: pal[i % pal.length] })) : [];

  const particle = (c, k, x, y, z, rot, col, alpha) => {
    c.save(); c.globalAlpha = clamp(alpha); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
    if (k === 'confetti') c.rect(-z, -z * 0.5, z * 2, z);
    else if (k === 'shard') { c.moveTo(0, -z * 1.8); c.lineTo(z * 0.8, 0); c.lineTo(0, z * 1.8); c.lineTo(-z * 0.8, 0); }
    else if (k === 'leaf') c.ellipse(0, 0, z * 1.5, z * 0.7, 0, 0, TAU);
    else if (k === 'star') { for (let i = 0; i < 8; i += 1) { const r = i % 2 ? z * 0.35 : z * 1.7; const a = (i / 8) * TAU; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
    else c.arc(0, 0, z * 0.8, 0, TAU);
    c.fill(); c.restore();
  };

  const glow = (c, x, y, r, col, a) => {
    if (a <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const rays = (c, x, y, n, w, rot, col, a, len = 620) => {
    if (a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, len);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath();
    for (let i = 0; i < n; i += 1) {
      const an = rot + (i / n) * TAU;
      c.moveTo(x, y); c.lineTo(x + Math.cos(an - w) * len, y + Math.sin(an - w) * len); c.lineTo(x + Math.cos(an + w) * len, y + Math.sin(an + w) * len);
    }
    c.fill();
  };

  const ring = (c, x, y, r, w, col, a, squash = 1, tilt = 0, from = 0, to = TAU) => {
    if (a <= 0 || r <= 0) return;
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1, squash);
    c.strokeStyle = rgba(col, a); c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, r, from, to); c.stroke(); c.restore();
  };

  const BREAK = 1.3;

  // Per-style entrance after the lock breaks.
  const entrance = (p) => {
    const e = out3(p); const b = back(p); const i = 1 - e;
    switch (d.fx) {
      case 'bronze': return { s: 0.7 + 0.3 * b, y: 90 * i };
      case 'silver': return { s: 0.5 + 0.5 * b, sx: Math.cos(i * TAU) };
      case 'gold': return { s: 0.3 + 0.7 * b, sx: Math.cos(i * TAU * 1.5), y: -40 * i };
      case 'crystal': return { s: 1.5 - 0.5 * e, blur: 16 * i };
      case 'ruby': return { s: 2.6 - 1.6 * back(clamp(p * 1.6)), shake: 14 * (1 - seg(p, 0.3, 0.8)) * (p > 0.3 ? 1 : 0) };
      case 'sapphire': return { s: 0.3 + 0.7 * e, x: Math.cos(e * TAU) * 160 * i, y: Math.sin(e * TAU) * 100 * i, r: -i * 3 };
      case 'emerald': return { s: 0.6 + 0.4 * b, x: -260 * i, y: 120 * i, skew: -0.5 * i };
      case 'diamond': return { s: 0.1 + 0.9 * b, sx: Math.cos(i * TAU * 2), hue: 160 * i };
      case 'crown': return { s: 0.8 + 0.2 * e, y: -380 * (1 - back(p)) };
      default: return { s: p < 0.25 ? 0.15 : 0.15 + 0.85 * back(seg(p, 0.25, 1)), sx: Math.cos(i * TAU * 2), r: i * 1.5, shake: p > 0.25 ? 12 * (1 - seg(p, 0.25, 0.7)) : 0 };
    }
  };

  const lock = (c, x, y, open, alpha) => {
    c.save(); c.globalAlpha = alpha; c.translate(x, y);
    c.strokeStyle = '#e8ebf5'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-18, -8); c.lineTo(-18, -26 - open * 14); c.arc(0, -26 - open * 14, 18, Math.PI, 0); c.lineTo(18, -8 - open * 22); c.stroke();
    c.fillStyle = '#e8ebf5'; c.beginPath(); c.roundRect(-32, -12, 64, 50, 10); c.fill();
    c.fillStyle = '#1a1d2b'; c.beginPath(); c.arc(0, 10, 8, 0, TAU); c.fill(); c.fillRect(-3, 12, 6, 14);
    c.restore();
  };

  const text = (c, str, x, y, size, fill, { font = 'Display', weight = 800, spacing = 0, alpha = 1, max = 640 } = {}) => {
    c.save(); c.globalAlpha = clamp(alpha);
    let s = size;
    c.letterSpacing = `${spacing}px`;
    c.font = `${weight} ${s}px ${font}, 'Arial Narrow', sans-serif`;
    const w = c.measureText(str).width;
    if (w > max) { s *= max / w; c.font = `${weight} ${s}px ${font}, 'Arial Narrow', sans-serif`; }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (typeof fill === 'function') c.fillStyle = fill(c, y, s); else c.fillStyle = fill;
    c.fillText(str, x, y); c.restore();
  };

  return (c, t) => {
    const pre = seg(t, 0, BREAK);
    const post = t - BREAK;
    const live = seg(t, BREAK, BREAK + 0.6);
    const settle = inOut(seg(t, 2.3, 3.1));
    const cx = W / 2; const cy = 360 - 70 * settle;
    const ent = post > 0 ? entrance(seg(t, BREAK, BREAK + 1.0 + tier * 0.3)) : { s: 1 };
    const shake = (post < 0 ? 7 * pre ** 3 : ent.shake || 0);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none';
    c.fillStyle = '#06070d'; c.fillRect(0, 0, W, H);
    c.translate(Math.sin(t * 90) * shake, Math.cos(t * 77) * shake);

    // background
    glow(c, cx, cy, 560, d.glow, 0.08 + 0.2 * pre + 0.22 * live);
    if (d.tier >= 6) glow(c, 120, 620, 380, pal[1], 0.25 * live);
    if (d.fx === 'mythic') { glow(c, 620, 120, 380, '#4de8ff', 0.3 * live); glow(c, 600, 640, 360, '#ff5fc8', 0.3 * live); }
    c.globalCompositeOperation = 'lighter';
    if (d.tier >= 1) rays(c, cx, cy, 10 + d.tier * 2, d.fx === 'diamond' ? 0.025 : 0.07, t * 0.25, d.glow, (0.18 + tier * 0.2) * live);
    if (d.tier >= 6) rays(c, cx, cy, 8, 0.12, -t * 0.35, pal[1], 0.16 * live);

    // charging motes
    if (post < 0.1) {
      for (const m of motes) {
        const p = seg(t, m.o, BREAK);
        if (p <= 0 || p >= 1) continue;
        const r = m.r * (1 - p * p); const a = m.a + p * 1.5;
        particle(c, 'dot', cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 0, pal[0], p);
      }
    }
    // ambient
    for (const m of ambient) {
      const fall = kind === 'leaf' ? -1 : 1;
      const y = (((m.y - t * m.v * fall) % H) + H) % H;
      particle(c, kind === 'confetti' ? 'dot' : kind, m.x + Math.sin(t + m.ph) * 20, y, m.z, t * m.spin, m.c, live * (0.35 + 0.4 * Math.sin(t * 3 + m.ph)));
    }

    // signature effects behind
    const fxA = live;
    if (d.fx === 'silver' || d.fx === 'sapphire') {
      for (let i = 0; i < (d.fx === 'silver' ? 2 : 3); i += 1) {
        const a = t * 1.6 + (i * TAU) / (d.fx === 'silver' ? 2 : 3);
        ring(c, cx, cy, 215, 4, pal[0], 0.8 * fxA, 1, 0, a, a + 1.3);
      }
      if (d.fx === 'sapphire') for (let i = 0; i < 6; i += 1) { const a = -t + i * 1.05; ring(c, cx, cy, 240, 2, pal[1], 0.6 * fxA, 1, 0, a, a + 0.5); }
    }
    if (['crystal', 'ruby', 'emerald', 'crown', 'mythic'].includes(d.fx) && post > 0) {
      for (let i = 0; i < 2; i += 1) { const p = ((post + i * 0.8) % 1.6) / 1.6; ring(c, cx, cy, 120 + p * 220, d.fx === 'ruby' ? 8 : 4, pal[i], (1 - p) * 0.6); }
    }
    if (d.fx === 'crown' || d.fx === 'sapphire') {
      for (let i = 0; i < 6; i += 1) { const a = t * 1.2 + (i * TAU) / 6; particle(c, 'star', cx + Math.cos(a) * 230, cy + Math.sin(a) * 230, 9, t * 2, pal[0], fxA); }
    }
    if (d.fx === 'mythic') {
      for (let i = 0; i < 3; i += 1) ring(c, cx, cy, 260, 4, pal[i], 0.8 * fxA, 0.38, (i - 1) * 0.6, t * 2.5 + i * 2, t * 2.5 + i * 2 + 3.5);
    }
    if (d.fx === 'diamond') {
      for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU + t * 0.5; const r = 225 + Math.sin(t * 2 + i) * 12; particle(c, 'shard', cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9, a + Math.PI / 2, pal[i % 3], 0.8 * fxA); }
    }
    glow(c, cx, cy, 260 + 15 * Math.sin(t * 3), d.glow, 0.55 * live);
    c.globalCompositeOperation = 'source-over';

    // trophy
    drawSprite(t);
    const base = 1 - 0.12 * settle;
    const blit = (img, { s = 1, sx = 1, x = 0, y = 0, r = 0, skew = 0 } = {}, alpha = 1) => {
      c.save(); c.globalAlpha = clamp(alpha); c.translate(cx + x, cy + y); c.rotate(r); c.transform(1, 0, skew, 1, 0, 0);
      c.scale(s * base * (Math.abs(sx) < 0.04 ? 0.04 : sx), s * base);
      c.drawImage(img, -sprite.width / 2, -sprite.height / 2); c.restore();
    };

    if (post < 0) {
      const tr = { s: 0.85 + 0.08 * pre };
      c.save(); c.shadowColor = d.glow; c.shadowBlur = 10 + 50 * pre;
      blit(tint('#2b3040'), tr, out3(seg(t, 0, 0.4))); c.restore();
      blit(tint(d.glow), tr, 0.55 * pre ** 2.5);
      // cracks of light
      const cr = seg(t, 0.5, BREAK);
      if (cr > 0) {
        const k = silx;
        k.globalCompositeOperation = 'source-over';
        k.clearRect(0, 0, sil.width, sil.height);
        k.save(); k.translate(sil.width / 2, sil.height / 2);
        k.strokeStyle = '#ffffff'; k.shadowColor = d.glow; k.shadowBlur = 14; k.lineWidth = 3.5; k.lineJoin = 'round';
        for (const pts of cracks) {
          k.beginPath(); k.moveTo(0, 0);
          const n = Math.ceil(cr * (pts.length - 1));
          for (let j = 1; j <= n; j += 1) k.lineTo(pts[j][0], pts[j][1]);
          k.stroke();
        }
        k.restore();
        k.globalCompositeOperation = 'destination-in';
        k.drawImage(sprite, 0, 0);
        blit(sil, tr);
      }
      lock(c, cx, cy + 10, out3(seg(t, 0.85, 1.2)), out3(seg(t, 0.1, 0.5)));
    } else {
      sweep(seg(t, 2.2, 2.9)); sweep(seg(t, 3.8, 4.5));
      const tr = { ...ent, y: (ent.y || 0) + Math.sin(t * 2.4) * 6 * live };
      // floor
      c.save(); c.translate(cx, cy + 215 * base); c.scale(1, 0.14); glow(c, 0, 0, 170, d.glow, 0.7 * live); c.restore();
      c.save();
      c.shadowColor = d.glow; c.shadowBlur = 30;
      const f = [];
      if (ent.blur > 0.3) f.push(`blur(${ent.blur}px)`);
      if (ent.hue > 1) f.push(`hue-rotate(${ent.hue}deg)`);
      if (f.length) c.filter = f.join(' ');
      blit(sprite, tr, seg(t, BREAK, BREAK + 0.15));
      c.restore();
      const white = 1 - seg(t, BREAK, BREAK + 0.7);
      if (white > 0) blit(tint('#ffffff'), tr, white * 0.9);
    }

    // burst
    if (post > 0) {
      for (let i = 0; i < 1 + Math.floor(d.tier / 3); i += 1) {
        const p = seg(post, i * 0.12, 0.8 + i * 0.12);
        if (p > 0 && p < 1) ring(c, cx, cy, 60 + out3(p) * 480, 14 * (1 - p) + 1, i ? pal[i] : '#ffffff', 1 - p);
      }
      for (const b of burst) {
        if (post > b.life) continue;
        const dist = (b.v * (1 - Math.exp(-post * 3))) / 3;
        particle(c, b.k, cx + Math.cos(b.a) * dist, cy + Math.sin(b.a) * dist + 90 * post * post, b.z, b.spin * post, b.c, 1 - (post / b.life) ** 2);
      }
      for (const f of fireworks) {
        const p = seg(t, f.t, f.t + 1.1);
        if (p <= 0 || p >= 1) continue;
        for (let i = 0; i < 22; i += 1) {
          const a = (i / 22) * TAU; const r = out3(p) * 110;
          particle(c, 'dot', f.x + Math.cos(a) * r, f.y + Math.sin(a) * r + 40 * p * p, 4 * (1 - p) + 1, 0, i % 2 ? f.c : '#ffffff', 1 - p);
        }
      }
      c.globalCompositeOperation = 'lighter';
      for (const s of sparks) {
        const p = ((post + s.ph) % s.per) / 0.6;
        if (p < 1) particle(c, 'star', cx + s.x, cy + s.y, s.z * Math.sin(p * Math.PI) * 0.7, p, '#ffffff', live);
      }
      c.globalCompositeOperation = 'source-over';
    }

    // titles
    c.setTransform(1, 0, 0, 1, 0, 0);
    const shade = c.createLinearGradient(0, 470, 0, H);
    shade.addColorStop(0, 'rgba(6,7,13,0)'); shade.addColorStop(0.5, `rgba(6,7,13,${0.75 * settle})`);
    c.fillStyle = shade; c.fillRect(0, 470, W, H - 470);

    if (post < 0) {
      const n = Math.max(1, Math.round(trophy.threshold * inOut(seg(t, 0.1, BREAK - 0.1))));
      text(c, `DAY ${n}`, cx, 640, 54, '#ffffff', { alpha: seg(t, 0.1, 0.4), spacing: 3 });
    }
    const a1 = out3(seg(t, 2.6, 3.1)); const a2 = out3(seg(t, 2.8, 3.4)); const a3 = out3(seg(t, 3.1, 3.6));
    text(c, `${trophy.rarity.toUpperCase()} TROPHY UNLOCKED`, cx, 548 + 14 * (1 - a1), 22, d.color, { font: 'Body', weight: 600, spacing: 4, alpha: a1 });
    c.save(); c.shadowColor = d.glow; c.shadowBlur = 24;
    text(c, trophy.title.toUpperCase(), cx, 604 + 24 * (1 - a2), 76, (cc, y, s) => {
      const g = cc.createLinearGradient(0, y - s / 2, 0, y + s / 2);
      g.addColorStop(0.2, '#ffffff'); g.addColorStop(1, d.color); return g;
    }, { alpha: a2, spacing: 1 });
    c.restore();
    text(c, `${trophy.name}  ·  ${trophy.threshold} day streak`, cx, 664 + 12 * (1 - a3), 26, '#dfe2ee', { font: 'Body', weight: 600, alpha: a3 });

    // flash, vignette, fades
    const peak = 0.55 + 0.25 * tier;
    const flash = post > 0 ? (1 - out3(seg(post, 0, 0.45))) * peak : seg(t, BREAK - 0.12, BREAK) * peak;
    if (flash > 0) { glow(c, cx, cy, 700, d.glow, flash); glow(c, cx, cy, 420, '#ffffff', flash); }
    const v = c.createRadialGradient(W / 2, H / 2, 250, W / 2, H / 2, 540);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    const fade = 1 - seg(t, 0, 0.25);
    if (fade > 0) { c.fillStyle = `rgba(6,7,13,${fade})`; c.fillRect(0, 0, W, H); }
  };
}
