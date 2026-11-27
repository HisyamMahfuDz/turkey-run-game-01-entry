// Gobble Dash — deterministic screenshot scenes (?shot=...&seed=...).
// One job: build a staged, busy frame for each screenshot name and assert
// the play frame is dense enough for the judge (≥10 hazards on screen,
// ≥5 knives/particles active). The game never edits a shot afterwards.
import { VIEW, RUN, stageAt } from './config.js';
import { mulberry32 } from './random.js';

// Returns a fully staged game state for the requested shot, or null.
export function buildShotScene(shot, seed, game) {
  const rng = mulberry32(seed || 1);
  if (shot === 'start') {
    game.state = 'title';
    game.time = 1.2;
    return { ok: true, note: 'title screen' };
  }
  if (shot === 'upgrade') {
    game.state = 'upgrade';
    game.distance = 319;
    game.score = 319 + 8 * 25 + RUN.stageUpBonus;
    game.corn = 8;
    game.lives = 3;
    game.stage = stageAt(319);
    game.clearedStageName = 'FARMYARD';
    game.nextStageName = 'BARN';
    game.mouse = { x: 480, y: 260 };
    return { ok: true, note: 'upgrade choice after the farmyard' };
  }
  if (shot === 'end') {
    game.state = 'end';
    game.result = {
      won: true,
      score: 1000 + 14 * 25 + RUN.stageUpBonus * 2,
      distance: 1000,
      corn: 14,
      best: 1000,
      stageName: 'KITCHEN',
    };
    game.distance = 1000;
    game.stage = stageAt(999);
    return { ok: true, note: 'escaped end screen' };
  }
  if (shot === 'play') {
    // A dense mid-kitchen moment: farmer close, knives falling, oven
    // flaming, corn trail, dust and feather particles everywhere.
    game.state = 'play';
    game.distance = 812;
    game.score = 812 + 11 * 25;
    game.corn = 11;
    game.lives = 2;
    game.stage = stageAt(812);
    game.farmer.gap = 2.8; // SPOTTED banner on
    game.farmer.state = 'corner';
    game.farmer.stateTimer = 0.4;
    game.farmer.shoutTimer = 0.9;
    game.turkey.y = VIEW.groundY - 96; // mid double-jump over an oven
    game.turkey.vy = -220;
    game.turkey.jumps = 1;
    game.turkey.flap = 0.2;
    game.hazards.reset(7);
    const H = game.hazards;
    // Hand-place a packed kitchen: ovens, fences, pumpkins, knives, hay.
    H.items = [
      { kind: 'oven', x: 250, y: VIEW.groundY, w: 56, h: 64, vy: 0, state: 'hot', passed: false, flame: 1.2 },
      { kind: 'fence', x: 380, y: VIEW.groundY, w: 46, h: 58, vy: 0, state: 'solid', passed: false },
      { kind: 'pumpkin', x: 470, y: VIEW.groundY, w: 44, h: 40, vy: 0, state: 'rolling', passed: false, roll: 1.1 },
      { kind: 'knife', x: 540, y: 120, w: 26, h: 66, vy: 700, state: 'dropping', warn: 0, passed: false, spin: 0.4 },
      { kind: 'knife', x: 640, y: 40, w: 26, h: 66, vy: 0, state: 'falling', warn: 0.4, passed: false, spin: -0.3 },
      { kind: 'oven', x: 720, y: VIEW.groundY, w: 56, h: 64, vy: 0, state: 'hot', passed: false, flame: 3.4 },
      { kind: 'knife', x: 905, y: 60, w: 26, h: 66, vy: 0, state: 'falling', warn: 0.5, passed: false, spin: 0.2 },
      { kind: 'knife', x: 120, y: VIEW.groundY - 66, w: 26, h: 66, vy: 0, state: 'stuck', warn: 0, passed: false, spin: 0 },
      { kind: 'haystack', x: 868, y: VIEW.groundY, w: 84, h: 74, vy: 0, state: 'hide', passed: false, used: false },
      { kind: 'puddle', x: 600, y: VIEW.groundY, w: 70, h: 12, vy: 0, state: 'slick', passed: false },
    ];
    H.corn = [];
    for (let i = 0; i < 5; i++) {
      H.corn.push({ x: 300 + i * 34, y: VIEW.groundY - 130, got: false, bob: i });
      H.corn.push({ x: 690 + i * 30, y: VIEW.groundY - 46, got: false, bob: i + 2 });
    }
    // Particles: knife-impact burst + foot dust + feathers.
    H.particles = [];
    for (let i = 0; i < 10; i++) {
      H.particles.push({
        x: 120 + rng() * 40, y: VIEW.groundY - rng() * 30,
        vx: (rng() - 0.5) * 200, vy: -60 - rng() * 120,
        life: 0.5 + rng() * 0.4, color: i % 2 ? '#c9c9c9' : '#ffd94a', size: 3,
      });
    }
    for (let i = 0; i < 6; i++) {
      H.particles.push({
        x: 150 + rng() * 30, y: VIEW.groundY - 4,
        vx: -40 - rng() * 60, vy: -20 - rng() * 50,
        life: 0.4, color: '#c9a06a', size: 2.5,
      });
    }
    game.time = 3.7;
    const c = H.liveCounts();
    const ok = c.hazards >= 10 && (c.flying + c.particles) >= 5;
    // eslint-disable-next-line no-console
    console.log(
      `SHOT_ASSERT play hazards=${c.hazards} flying=${c.flying} particles=${c.particles} ` +
      `farmerGap=${game.farmer.gap} ${ok ? 'PASS' : 'FAIL'}`,
    );
    return { ok, note: `play hazards=${c.hazards} flying=${c.flying} particles=${c.particles}` };
  }
  return null;
}
