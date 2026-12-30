/**
 * Built-in trophy list for the public website and the video renderer.
 * Mirrors the default catalog in the backend gamification config.
 */
const t = (key, threshold, name, title, rarity, description, message) => ({ key, threshold, name, title, rarity, description, message });

export const TROPHY_CATALOG = [
  t('bronze-flame', 3, 'Bronze Flame', 'Getting Started', 'common',
    'Forged in bronze for the first spark of a real habit.',
    'Three days down. The fire is lit.'),
  t('silver-flame', 7, 'Silver Flame', 'Consistency Starter', 'uncommon',
    'Polished silver for a full week of showing up.',
    'A whole week strong. This is becoming who you are.'),
  t('golden-flame', 14, 'Golden Flame', 'Disciplined', 'rare',
    'Solid gold for two weeks of choosing effort over excuses.',
    'Fourteen days of discipline. Momentum is yours.'),
  t('crystal-flame', 20, 'Crystal Flame', 'Unstoppable', 'superior',
    'Cut crystal that holds the light of twenty training days.',
    'Twenty days in. Nothing is slowing you down.'),
  t('ruby-flame', 30, 'Ruby Flame', 'Iron Will', 'epic',
    'A burning ruby for a month of unbroken resolve.',
    'A full month. Your will is made of iron.'),
  t('sapphire-flame', 45, 'Sapphire Flame', 'Dedicated Athlete', 'heroic',
    'Deep sapphire awarded to athletes who train through every season of motivation.',
    'Forty-five days. You train like an athlete now.'),
  t('emerald-flame', 60, 'Emerald Flame', 'Fitness Warrior', 'exalted',
    'Battle-worn emerald for sixty days on the front line.',
    'Sixty days of grit. Warriors are built like this.'),
  t('diamond-trophy', 90, 'Diamond Trophy', 'Elite Performer', 'legendary',
    'Pressure made this diamond. Ninety days made this performer.',
    'Ninety days. Welcome to the elite.'),
  t('legendary-crown', 180, 'Legendary Crown', 'Legendary', 'ascendant',
    'A crown reserved for those who ruled their routine for half a year.',
    'Half a year of greatness. Wear the crown.'),
  t('mythic-trophy', 365, 'Mythic Trophy', 'Year of Strength', 'mythic',
    'The rarest relic in the hall, earned by a full year of strength.',
    '365 days. You did what legends only talk about.'),
];
