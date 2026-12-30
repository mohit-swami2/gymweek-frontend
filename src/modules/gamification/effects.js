import { getDesign } from './trophyDesigns.js';

/** Per-style celebration settings. `reveal` and `particles` map to CSS in gamification.css. */
const EFFECTS = {
  bronze: { reveal: 'rise', particles: 'embers', count: 14, rays: 0, celebration: 'celebrate-spark', speed: 0.85 },
  silver: { reveal: 'spin', particles: 'float', count: 20, rays: 1, celebration: 'celebrate-shimmer', speed: 0.9 },
  gold: { reveal: 'flip', particles: 'sparkle', count: 26, rays: 1, celebration: 'celebrate-gold', speed: 1 },
  crystal: { reveal: 'shatter', particles: 'shards', count: 24, rays: 1, celebration: 'celebrate-prism', speed: 1 },
  ruby: { reveal: 'slam', particles: 'embers', count: 34, rays: 1, celebration: 'celebrate-prism', speed: 1 },
  sapphire: { reveal: 'orbit', particles: 'float', count: 30, rays: 1, celebration: 'celebrate-prism', speed: 1.05 },
  emerald: { reveal: 'slash', particles: 'leaves', count: 28, rays: 2, celebration: 'celebrate-prism', speed: 1.05 },
  diamond: { reveal: 'prism', particles: 'shards', count: 40, rays: 2, celebration: 'celebrate-grand', speed: 1.1 },
  crown: { reveal: 'descend', particles: 'sparkle', count: 42, rays: 2, celebration: 'celebrate-grand', speed: 1.15 },
  mythic: { reveal: 'mythic', particles: 'vortex', count: 56, rays: 3, celebration: 'celebrate-mythic', speed: 1.3 },
};

export const getEffects = (achievement) => {
  const design = getDesign(achievement.artwork, achievement.rarity);
  const fx = EFFECTS[design.fx] || EFFECTS.bronze;
  const t = (ms) => Math.round(ms * fx.speed);
  return {
    ...fx,
    design,
    animation: achievement.animation || achievement.key || design.key,
    timeline: { trophy: t(650), glow: t(1500), title: t(1800), count: t(2300), countFor: t(1100), message: t(2900), finale: t(3400) },
  };
};

export const rarityLabel = (rarity = 'common') => rarity.charAt(0).toUpperCase() + rarity.slice(1);
export const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');
export const days = (n) => `${n} day${n === 1 ? '' : 's'}`;
