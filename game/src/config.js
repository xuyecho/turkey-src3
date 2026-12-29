// Every tuning number and colour for Tom's Great Escape, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Distance, in metres, Tom must cover to reach the Freedom Forest and escape. */
export const ESCAPE_DISTANCE = 3000;

/** Zone boundaries in metres: farmyard, cornfield, kitchen. */
export const ZONES = [
  { name: 'FARMYARD', until: 900 },
  { name: 'CORNFIELD', until: 1900 },
  { name: 'KITCHEN', until: ESCAPE_DISTANCE },
];

export const PLAYER = {
  x: 230,
  width: 62,
  height: 54,
  slideHeight: 30,
  gravity: 2600,
  jumpSpeed: 980,
  doubleJumpSpeed: 880,
  invulnerable: 1.6,
  /** Pixels per second Tom runs at the start; grows with distance. */
  baseSpeed: 330,
  speedPerMetre: 0.055,
  maxSpeed: 560,
};

export const FARMER = {
  /** Screen gap, in px, between Tom and Farmer Hank at the start of a run. */
  startGap: 300,
  /** Gap lost when Tom stumbles into an obstacle or a knife. */
  hitPenalty: 95,
  /** Gap lost when Tom wades a mud puddle instead of jumping it. */
  puddlePenalty: 34,
  /** Gap gained by a clean dash. */
  dashBonus: 46,
  /** Gap gained each time Tom crosses a 500 m milestone. */
  milestoneBonus: 26,
  /** Gap gained by slipping out of a haystack before Hank finds him. */
  hideBonus: 64,
  /** How long Hank pokes a haystack before he finds a hiding turkey, in seconds. */
  searchTime: 2.1,
};

export const DASH = { cooldown: 2.6, time: 0.32, speedBonus: 420 };

export const LIVES = 3;

/** Spawn pacing: seconds between obstacle waves, shrinking as Tom runs further. */
export const SPAWN = { firstDelay: 1.1, base: 1.15, min: 0.52, shrinkPerMetre: 0.00016 };

export const PICKUP = { corn: 10, pie: 25, feather: 50 };

/** Combo: every 5 pickups without a stumble raises the multiplier by 1, up to x5. */
export const COMBO = { perStreak: 5, max: 5 };

export const PALETTE = {
  skyTop: '#3a1c4d',
  skyMid: '#c65a2e',
  skyLow: '#f2a03d',
  sun: '#ffd97a',
  cloud: '#f7d9b0',
  hillFar: '#7a4a2b',
  hillNear: '#5d3a22',
  ground: '#8a5a2e',
  groundTop: '#b5773a',
  grass: '#c98f3f',
  cornStalk: '#4d7a2e',
  cornLeaf: '#6da33c',
  barn: '#8c2f26',
  barnRoof: '#5e1f18',
  fence: '#6e4520',
  hay: '#e8c25a',
  hayDark: '#c99a2e',
  pumpkin: '#e86a1c',
  pumpkinDark: '#b94e10',
  oven: '#3d3a45',
  ovenDoor: '#221f26',
  fire: '#ff7a1a',
  fireCore: '#ffd23d',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2c14',
  turkeyBody: '#8a5a2e',
  turkeyBelly: '#c99a5e',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c65a2e', '#8a3b1e'],
  turkeyHead: '#e8e2d2',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a03d',
  farmerShirt: '#3d6e9e',
  farmerOveralls: '#2e4d6e',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b25a',
  farmerBeard: '#e8e2d2',
  panel: 'rgba(24, 12, 6, 0.78)',
  panelEdge: '#f2a03d',
  text: '#fff3dd',
  muted: '#e8c9a0',
  danger: '#ff5a3c',
  good: '#7ddc5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'toms-great-escape.best';
