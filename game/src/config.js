// Gobble Dash — tuning and stage table.
// One job: every number the game balances on lives here, so tuning never
// means hunting through the render or physics code.
export const VIEW = { w: 960, h: 540, groundY: 452 };

export const PLAYER = {
  x: 170, // fixed screen x; the world scrolls past
  w: 58,
  h: 52,
  gravity: 1800,
  jumpSpeed: 800,
  doubleJumpSpeed: 640,
  baseSpeed: 265, // world scroll px/s at full run
  slowSpeed: 150, // holding back (Left / A)
  sprintSpeed: 360, // holding forward (Right / D)
  stumbleSlow: 0.45, // speed multiplier right after a hit
  hideTime: 1.6, // seconds the farmer searches a haystack
};

export const FARMER = {
  startGap: 26, // metres behind the turkey at run start
  catchGap: 0.5, // gap at or below this = caught
  maxGap: 46, // gap cap (farmer never falls further behind)
  closePerHit: 5, // metres he gains when the turkey stumbles
  closePerSecond: 0.55, // slow creep while the turkey dawdles
  farPerSecond: 1.4, // how fast a clean sprint opens the gap
  spotRange: 3.5, // gap below this flashes SPOTTED!
};

export const RUN = {
  escapeDistance: 1000, // metres to the woods = win
  lives: 3,
  cornScore: 25,
  metreScore: 1, // points per metre survived
  stageUpBonus: 150,
};

// Stages the run passes through: name, metre range, palette, hazard mix.
// The kitchen is where the oven and the carving knives live.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    from: 0,
    to: 320,
    sky: ['#f7c873', '#f2a65a'],
    ground: '#8a5a2e',
    grass: '#7fae4c',
    hazardMix: { fence: 0.42, pumpkin: 0.3, knife: 0.12, oven: 0, puddle: 0.16 },
    spawnGap: [200, 300],
  },
  {
    id: 'barn',
    name: 'BARN',
    from: 320,
    to: 650,
    sky: ['#e8935a', '#c96a3f'],
    ground: '#6e4522',
    grass: '#a8873c',
    hazardMix: { fence: 0.34, pumpkin: 0.22, knife: 0.2, oven: 0.06, puddle: 0.18 },
    spawnGap: [170, 270],
  },
  {
    id: 'kitchen',
    name: 'KITCHEN',
    from: 650,
    to: 1000,
    sky: ['#d96a4a', '#8f3b2e'],
    ground: '#5d3a28',
    grass: '#b0703c',
    hazardMix: { fence: 0.22, pumpkin: 0.16, knife: 0.3, oven: 0.22, puddle: 0.1 },
    spawnGap: [150, 240],
  },
];

// Upgrade cards offered between stages. One pick, visible depth.
export const UPGRADES = [
  {
    id: 'feather-shield',
    name: 'FEATHER SHIELD',
    blurb: '+1 heart — one more stumble before dinner.',
    key: '1',
  },
  {
    id: 'corn-magnet',
    name: 'CORN MAGNET',
    blurb: 'Corn flies to you from twice as far.',
    key: '2',
  },
  {
    id: 'sprint-boots',
    name: 'SPRINT BOOTS',
    blurb: '+12% run speed — the farmer eats dust.',
    key: '3',
  },
];

export function stageAt(distance) {
  for (const s of STAGES) if (distance < s.to) return s;
  return STAGES[STAGES.length - 1];
}

export function stageIndexAt(distance) {
  for (let i = 0; i < STAGES.length; i++) if (distance < STAGES[i].to) return i;
  return STAGES.length - 1;
}
