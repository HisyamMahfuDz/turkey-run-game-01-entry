// Gobble Dash — game loop and state machine.
// One job: wire the pieces together. States: title → play → upgrade →
// play → end. Shot mode (?shot=) renders one staged frame and stops.
import { VIEW, PLAYER, FARMER, RUN, STAGES, stageAt, stageIndexAt, UPGRADES } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Turkey } from './turkey.js';
import { FarmerAI } from './farmer.js';
import { HazardField } from './hazards.js';
import { World } from './world.js';
import { drawHud, drawTitle, drawUpgrade, drawEnd } from './hud.js';
import { buildShotScene } from './shots.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.input = new Input();
    this.sfx = new Sfx();
    this.turkey = new Turkey();
    this.farmer = new FarmerAI();
    this.hazards = new HazardField(20261127);
    this.world = new World();
    this.state = 'title'; // title | play | upgrade | end
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.corn = 0;
    this.lives = RUN.lives;
    this.maxLives = RUN.lives;
    this.stage = stageAt(0);
    this.stageIndex = 0;
    this.nextStageName = '';
    this.upgradesTaken = [];
    this.magnet = false;
    this.speedBoost = 1;
    this.best = 0;
    this.result = null;
    this.shotMode = null;
    this.mouse = { x: 0, y: 0 };
    this.last = performance.now();
    this.dustTimer = 0;
    this.loadBest();
  }

  loadBest() {
    try {
      this.best = Number(localStorage.getItem('gobble-dash-best') || 0);
    } catch {
      this.best = 0;
    }
  }

  saveBest() {
    try {
      localStorage.setItem('gobble-dash-best', String(Math.floor(this.best)));
    } catch {
      // storage unavailable: best is session-only
    }
  }

  reset() {
    this.turkey.reset();
    this.farmer.reset();
    this.hazards.reset(20261127 + Math.floor(Math.random() * 1000));
    this.distance = 0;
    this.score = 0;
    this.corn = 0;
    this.lives = RUN.lives;
    this.maxLives = RUN.lives;
    this.stage = stageAt(0);
    this.stageIndex = 0;
    this.upgradesTaken = [];
    this.magnet = false;
    this.speedBoost = 1;
    this.result = null;
    this.state = 'play';
    this.sfx.gobble();
  }

  start() {
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    const seed = Number(params.get('seed') || 1);
    if (shot) {
      this.shotMode = shot;
      const built = buildShotScene(shot, seed, this);
      if (!built) {
        document.title = 'Gobble Dash — unknown shot';
        return;
      }
      this.render(0);
      document.title = `Gobble Dash — shot ${shot} (${built.note})`;
      return;
    }
    this.render(0);
    requestAnimationFrame((t) => this.frame(t));
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.mouse = { x: this.input.mouse.x, y: this.input.mouse.y };
    this.update(dt);
    this.render(dt);
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  update(dt) {
    if (this.input.wasPressed('m')) this.sfx.muted = !this.sfx.muted;

    if (this.state === 'title') {
      const click = this.input.consumeClick();
      const startBtn =
        click && click.x > 350 && click.x < 610 && click.y > 422 && click.y < 474;
      if (this.input.wasPressed('Enter', ' ') || startBtn) {
        this.sfx.unlock();
        this.reset();
      }
      return;
    }

    if (this.state === 'upgrade') {
      const click = this.input.consumeClick();
      const bw = 240;
      const bh = 190;
      const gap = 24;
      const x0 = VIEW.w / 2 - (bw * 3 + gap * 2) / 2;
      let pickIndex = -1;
      if (this.input.wasPressed('1')) pickIndex = 0;
      if (this.input.wasPressed('2')) pickIndex = 1;
      if (this.input.wasPressed('3')) pickIndex = 2;
      if (click) {
        for (let i = 0; i < 3; i++) {
          const x = x0 + i * (bw + gap);
          if (click.x > x && click.x < x + bw && click.y > 170 && click.y < 360) pickIndex = i;
        }
      }
      if (pickIndex >= 0) this.applyUpgrade(UPGRADES[pickIndex]);
      return;
    }

    if (this.state === 'end') {
      const click = this.input.consumeClick();
      const againBtn =
        click && click.x > 350 && click.x < 610 && click.y > 366 && click.y < 418;
      if (this.input.wasPressed('r', 'R', 'Enter', ' ') || againBtn) {
        this.reset();
      }
      return;
    }

    // ---- play ----
    if (this.input.wasPressed('r', 'R')) {
      this.reset();
      return;
    }

    // Jump / double-jump.
    if (this.input.wasPressed('ArrowUp', 'w', ' ', 'Spacebar')) {
      this.turkey.jump(this.sfx);
    }
    // Hide in a haystack.
    if (this.input.wasPressed('ArrowDown', 's')) {
      const hay = this.hazards.haystackNear(this.turkey);
      if (hay && !this.turkey.airborne) {
        hay.used = true;
        this.turkey.hide(PLAYER.hideTime);
        this.sfx.gobble();
      }
    }

    // Speed: forward sprints, back dawdles, duck slows.
    let speed = PLAYER.baseSpeed * this.speedBoost;
    if (this.input.isHeld('ArrowRight', 'd')) speed = PLAYER.sprintSpeed * this.speedBoost;
    if (this.input.isHeld('ArrowLeft', 'a')) speed = PLAYER.slowSpeed;
    speed *= this.turkey.speedMultiplier;
    if (this.turkey.hidden) speed = 0;

    const scrollPx = speed * dt;
    this.distance += (scrollPx / 100) * 2.2; // ~2.2m per 100px
    this.score += scrollPx * 0.02 * RUN.metreScore;

    this.turkey.update(dt, this.input);
    this.farmer.update(dt, {
      turkeyHidden: this.turkey.hidden,
      turkeySpeed: speed,
      turkeyDucking: this.turkey.ducking,
    });
    this.hazards.spawnAhead(this.world.scroll + 960, this.distance);
    this.hazards.update(dt, scrollPx, this.turkey, this.magnet);
    this.world.update(dt, scrollPx);

    // Foot dust while running.
    this.dustTimer -= dt;
    if (!this.turkey.airborne && speed > 100 && this.dustTimer <= 0) {
      this.hazards.footDust(this.turkey.x - 16, VIEW.groundY);
      this.dustTimer = 0.12;
    }

    // Corn.
    const eaten = this.hazards.cornTest(this.turkey);
    if (eaten > 0) {
      this.corn += eaten;
      this.score += eaten * RUN.cornScore;
      this.sfx.corn();
    }

    // Hits.
    const hit = this.hazards.hitTest(this.turkey);
    if (hit) {
      if (this.turkey.hit()) {
        this.lives--;
        this.farmer.stumbleHit();
        this.sfx.stumble();
        this.hazards.burst(this.turkey.x, this.turkey.y - 26, 12, '#ff8a7a');
        if (this.farmer.spotted) this.sfx.spotted();
      }
    }

    // Stage transitions → upgrade choice.
    const idx = stageIndexAt(this.distance);
    if (idx > this.stageIndex && idx < 3) {
      this.stageIndex = idx;
      this.stage = stageAt(this.distance);
      this.score += RUN.stageUpBonus;
      this.clearedStageName = STAGES[idx - 1].name;
      this.nextStageName = ['FARMYARD', 'BARN', 'KITCHEN'][idx];
      this.state = 'upgrade';
      this.sfx.fanfare();
      return;
    }
    this.stage = stageAt(this.distance);

    // Win / lose.
    if (this.distance >= RUN.escapeDistance) return this.finish(true);
    if (this.farmer.caught || this.lives <= 0) return this.finish(false);
  }

  applyUpgrade(u) {
    this.upgradesTaken.push(u.id);
    if (u.id === 'feather-shield') {
      this.maxLives++;
      this.lives++;
    } else if (u.id === 'corn-magnet') {
      this.magnet = true;
    } else if (u.id === 'sprint-boots') {
      this.speedBoost = 1.12;
    }
    this.sfx.corn();
    this.state = 'play';
  }

  finish(won) {
    this.best = Math.max(this.best, Math.floor(this.distance));
    this.saveBest();
    this.result = {
      won,
      score: Math.floor(this.score),
      distance: this.distance,
      corn: this.corn,
      best: this.best,
      stageName: this.stage.name,
    };
    this.state = 'end';
    if (won) this.sfx.fanfare();
    else this.sfx.caught();
  }

  render(dt) {
    const ctx = this.ctx;
    this.world.draw(ctx, this.stage, this.distance);
    this.hazards.draw(ctx, this.time);
    if (this.state !== 'title') {
      if (!this.turkey.hidden) this.turkey.draw(ctx, this.time);
      this.farmer.draw(ctx, this.turkey.x, this.time);
    }
    if (this.state === 'play') {
      drawHud(ctx, {
        score: Math.floor(this.score),
        distance: this.distance,
        lives: this.lives,
        maxLives: this.maxLives,
        stage: this.stage,
        farmerGap: this.farmer.gap,
        spotted: this.farmer.spotted,
        corn: this.corn,
        muted: this.sfx.muted,
      });
    } else if (this.state === 'title') {
      // A turkey idles on the title screen.
      this.turkey.draw(ctx, this.time);
      drawTitle(ctx, this.time);
    } else if (this.state === 'upgrade') {
      drawHud(ctx, {
        score: Math.floor(this.score),
        distance: this.distance,
        lives: this.lives,
        maxLives: this.maxLives,
        stage: this.stage,
        farmerGap: this.farmer.gap,
        spotted: false,
        corn: this.corn,
        muted: this.sfx.muted,
      });
      drawUpgrade(ctx, {
        stage: this.stage,
        clearedStageName: this.clearedStageName,
        nextStageName: this.nextStageName,
        mouse: this.mouse,
      });
    } else if (this.state === 'end' && this.result) {
      drawEnd(ctx, this.result);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  window.__gobble = game; // debug hook for local playtesting
  game.start();
});
