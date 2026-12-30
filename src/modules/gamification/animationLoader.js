// Each animation is its own file and is fetched only when shown.
const files = import.meta.glob('./animations/*.json', { query: '?url', import: 'default', eager: true });
const cache = new Map();
let player;

export const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export const hasAnimation = (name) => Boolean(files[`./animations/${name}.json`]);

export const loadPlayer = () => {
  // The light build avoids eval, which the content security policy blocks.
  player ||= import('lottie-web/build/player/lottie_light').then((m) => m.default || m).catch((err) => {
    player = null;
    throw err;
  });
  return player;
};

export const loadAnimation = (name) => {
  if (!hasAnimation(name)) return Promise.reject(new Error(`Unknown animation ${name}`));
  if (!cache.has(name)) {
    const pending = fetch(files[`./animations/${name}.json`])
      .then((res) => {
        if (!res.ok) throw new Error(`Animation ${name} failed to load`);
        return res.text();
      });
    pending.catch(() => cache.delete(name));
    cache.set(name, pending);
  }
  // Lottie mutates its input, so every instance gets a fresh copy.
  return cache.get(name).then((text) => JSON.parse(text));
};
