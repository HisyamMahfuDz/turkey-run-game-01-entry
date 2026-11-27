// Gobble Dash — hazards, pickups and particles.
// One job: everything the turkey dodges, collects or kicks up.
import { VIEW, stageAt } from './config.js';
import { mulberry32, pick, range } from './random.js';

// Hazard kinds: fence (jump it), pumpkin (jump or duck under the roll),
// knife (falls from above — watch the shadow), oven (hot zone, jump it),
// puddle (slip: stumble), haystack (hide spot, not a hazard).
export class HazardField {
  constructor(seed) {
    this.rng = mulberry32(seed || 20261127);
    this.items = []; // {kind, x, y, w, h, vy, state, passed}
    this.corn = []; // {x, y, got}
    this.particles = []; // {x, y, vx, vy, life, color, size}
    this.nextSpawnX = 700;
    this.spawned = 0;
  }

  reset(seed) {
    this.rng = mulberry32(seed || 20261127);
    this.items = [];
    this.corn = [];
    this.particles = [];
    this.nextSpawnX = 700;
    this.spawned = 0;
  }

  // Spawn ahead of the run as the world scrolls; x is world px.
  spawnAhead(worldX, distance) {
    const stage = stageAt(distance);
    while (this.nextSpawnX < worldX + 1400) {
      const kind = pick(this.rng, stage.hazardMix);
      const gap = range(this.rng, stage.spawnGap[0], stage.spawnGap[1]);
      const x = this.nextSpawnX;
      this.nextSpawnX += gap + 90;
      this.spawned++;
      if (kind === 'knife') {
        this.items.push({
          kind, x, y: -30, w: 26, h: 66, vy: 0, state: 'falling',
          warn: 0.75, passed: false, spin: range(this.rng, -2, 2),
        });
      } else if (kind === 'oven') {
        this.items.push({
          kind, x, y: VIEW.groundY, w: 56, h: 64, vy: 0, state: 'hot',
          passed: false, flame: this.rng() * 10,
        });
      } else if (kind === 'fence') {
        this.items.push({
          kind, x, y: VIEW.groundY, w: 46, h: 58, vy: 0, state: 'solid',
          passed: false,
        });
      } else if (kind === 'pumpkin') {
        this.items.push({
          kind, x, y: VIEW.groundY, w: 44, h: 40, vy: 0, state: 'rolling',
          passed: false, roll: this.rng() * 6,
        });
      } else if (kind === 'puddle') {
        this.items.push({
          kind, x, y: VIEW.groundY, w: 70, h: 12, vy: 0, state: 'slick',
          passed: false,
        });
      }
      // Corn trails: a line of 3 above the ground, sometimes over a hazard.
      if (this.rng() < 0.75) {
        const cy = this.rng() < 0.4 ? VIEW.groundY - 110 : VIEW.groundY - 46;
        for (let i = 0; i < 3; i++) {
          this.corn.push({ x: x + 60 + i * 34, y: cy, got: false, bob: this.rng() * 6 });
        }
      }
      // A haystack hide-spot every ~9 spawns.
      if (this.spawned % 9 === 4) {
        this.items.push({
          kind: 'haystack', x: x + 260, y: VIEW.groundY, w: 84, h: 74,
          vy: 0, state: 'hide', passed: false, used: false,
        });
      }
    }
  }

  update(dt, scrollPx, turkey, magnet) {
    // Move the world: items scroll left by scrollPx.
    for (const it of this.items) it.x -= scrollPx;
    for (const c of this.corn) c.x -= scrollPx;
    // Knives fall once they are on screen.
    for (const it of this.items) {
      if (it.kind === 'knife') {
        if (it.state === 'falling') {
          if (it.x < 1000 && it.x > -50) {
            it.warn -= dt;
            if (it.warn <= 0) {
              it.vy = 900;
              it.state = 'dropping';
            }
          }
        } else if (it.state === 'dropping') {
          it.y += it.vy * dt;
          it.vy += 2600 * dt;
          if (it.y >= VIEW.groundY - it.h) {
            it.y = VIEW.groundY - it.h;
            it.state = 'stuck';
            this.burst(it.x + 13, VIEW.groundY, 8, '#c9c9c9');
          }
        }
      }
      if (it.kind === 'pumpkin' && it.state === 'rolling') it.roll += dt * 9;
      if (it.kind === 'oven') it.flame += dt * 8;
    }
    // Corn magnet pulls nearby corn toward the turkey.
    const reach = magnet ? 150 : 46;
    for (const c of this.corn) {
      if (c.got) continue;
      const dx = turkey.x - c.x;
      const dy = (turkey.y - 26) - c.y;
      const d = Math.hypot(dx, dy);
      if (d < reach) {
        c.x += (dx / (d || 1)) * 320 * dt;
        c.y += (dy / (d || 1)) * 320 * dt;
      }
    }
    // Particles.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    // Cull behind.
    this.items = this.items.filter((it) => it.x > -220);
    this.corn = this.corn.filter((c) => c.x > -60 && !c.got);
  }

  burst(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 160;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
        life: 0.4 + Math.random() * 0.4, color, size: 2 + Math.random() * 3,
      });
    }
  }

  footDust(x, y) {
    this.particles.push({
      x, y, vx: -40 - Math.random() * 40, vy: -30 - Math.random() * 40,
      life: 0.35, color: '#c9a06a', size: 2.5,
    });
  }

  // Collision test against the turkey's box. Returns the hitting item or null.
  // Haystacks never hit; knives only hit while falling/dropping.
  hitTest(turkey) {
    const tx0 = turkey.x - 22;
    const tx1 = turkey.x + 26;
    const ty0 = turkey.y - (turkey.ducking ? 34 : 50);
    const ty1 = turkey.y;
    for (const it of this.items) {
      if (it.passed) continue;
      if (it.kind === 'haystack') continue;
      let ix0 = it.x;
      let ix1 = it.x + it.w;
      let iy0;
      let iy1 = VIEW.groundY;
      if (it.kind === 'knife') {
        if (it.state !== 'dropping' && it.state !== 'stuck') continue;
        ix0 = it.x - 4;
        ix1 = it.x + it.w + 4;
        iy0 = it.y;
        iy1 = it.y + it.h;
      } else if (it.kind === 'fence') {
        iy0 = VIEW.groundY - it.h;
      } else if (it.kind === 'oven') {
        iy0 = VIEW.groundY - it.h;
        ix0 = it.x + 6;
        ix1 = it.x + it.w - 6;
      } else if (it.kind === 'pumpkin') {
        iy0 = VIEW.groundY - it.h;
      } else if (it.kind === 'puddle') {
        iy0 = VIEW.groundY - 8;
        iy1 = VIEW.groundY + 4;
      }
      if (tx1 > ix0 && tx0 < ix1 && ty1 > iy0 && ty0 < iy1) {
        it.passed = true;
        return it;
      }
      if (it.x + it.w < tx0) it.passed = true;
    }
    return null;
  }

  // Corn pickup test. Returns how many were eaten this frame.
  cornTest(turkey) {
    let n = 0;
    const cx = turkey.x;
    const cy = turkey.y - 26;
    for (const c of this.corn) {
      if (c.got) continue;
      if (Math.hypot(c.x - cx, c.y - cy) < 42) {
        c.got = true;
        n++;
        this.burst(c.x, c.y, 5, '#ffd94a');
      }
    }
    return n;
  }

  // Nearest unused haystack within reach of the turkey, or null.
  haystackNear(turkey) {
    for (const it of this.items) {
      if (it.kind !== 'haystack' || it.used) continue;
      if (Math.abs(it.x + it.w / 2 - turkey.x) < 70) return it;
    }
    return null;
  }

  // Counts for the play-shot assertion (how busy is this frame?).
  liveCounts() {
    let hazards = 0;
    let flying = 0;
    for (const it of this.items) {
      if (it.x > -80 && it.x < 1040) {
        hazards++;
        if (it.kind === 'knife' && (it.state === 'dropping' || it.state === 'falling')) flying++;
      }
    }
    const activeParticles = this.particles.filter((p) => p.life > 0).length;
    return { hazards, flying, particles: activeParticles };
  }

  draw(ctx, t) {
    // Corn first (behind hazards).
    for (const c of this.corn) {
      const bobY = Math.sin(t * 4 + c.bob) * 3;
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + bobY, 9, 13, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a13c';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + bobY, 4, 9, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const it of this.items) {
      if (it.x < -160 || it.x > 1120) continue;
      if (it.kind === 'fence') {
        ctx.fillStyle = '#7a4a22';
        ctx.fillRect(it.x, VIEW.groundY - it.h, 6, it.h);
        ctx.fillRect(it.x + it.w - 6, VIEW.groundY - it.h, 6, it.h);
        ctx.fillRect(it.x, VIEW.groundY - it.h + 8, it.w, 7);
        ctx.fillRect(it.x, VIEW.groundY - it.h + 30, it.w, 7);
      } else if (it.kind === 'pumpkin') {
        ctx.save();
        ctx.translate(it.x + it.w / 2, VIEW.groundY - it.h / 2);
        ctx.rotate(it.roll * 0.2);
        ctx.fillStyle = '#e8722a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c85a17';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 19, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#5d8a2e';
        ctx.fillRect(-2, -24, 4, 8);
        ctx.restore();
      } else if (it.kind === 'oven') {
        // Oven with open door, flames and a "HOT!" sign.
        ctx.fillStyle = '#3d3d3d';
        ctx.fillRect(it.x, VIEW.groundY - it.h, it.w, it.h);
        ctx.fillStyle = '#222';
        ctx.fillRect(it.x + 6, VIEW.groundY - 48, it.w - 12, 36);
        const f = Math.sin(it.flame) * 3;
        ctx.fillStyle = '#ff7b24';
        ctx.beginPath();
        ctx.moveTo(it.x + 12, VIEW.groundY - 12);
        ctx.quadraticCurveTo(it.x + 17, VIEW.groundY - 36 - f, it.x + 23, VIEW.groundY - 12);
        ctx.moveTo(it.x + 33, VIEW.groundY - 12);
        ctx.quadraticCurveTo(it.x + 38, VIEW.groundY - 32 - f, it.x + 44, VIEW.groundY - 12);
        ctx.fill();
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath();
        ctx.moveTo(it.x + 20, VIEW.groundY - 12);
        ctx.quadraticCurveTo(it.x + 25, VIEW.groundY - 28 - f, it.x + 30, VIEW.groundY - 12);
        ctx.fill();
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(it.x + 4, VIEW.groundY - it.h - 18, it.w - 8, 15);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('HOT!', it.x + 14, VIEW.groundY - it.h - 7);
      } else if (it.kind === 'knife') {
        if (it.state === 'falling') {
          // Warning shadow + glint on the ground.
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath();
          ctx.ellipse(it.x + 13, VIEW.groundY + 2, 18, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#c0392b';
          ctx.font = 'bold 14px sans-serif';
          ctx.fillText('!', it.x + 8, VIEW.groundY - 84);
        }
        ctx.save();
        ctx.translate(it.x + 13, it.y + 33);
        ctx.rotate(it.spin * 0.1 + (it.state === 'dropping' ? 0.5 : 0));
        // Blade.
        ctx.fillStyle = '#dfe6ea';
        ctx.beginPath();
        ctx.moveTo(-5, -33);
        ctx.lineTo(5, -33);
        ctx.lineTo(9, 6);
        ctx.lineTo(0, 16);
        ctx.lineTo(-9, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(-8, -33, 16, 5);
        // Handle.
        ctx.fillStyle = '#5d3517';
        ctx.fillRect(-5, 12, 10, 20);
        ctx.restore();
      } else if (it.kind === 'puddle') {
        ctx.fillStyle = '#b07a2e';
        ctx.beginPath();
        ctx.ellipse(it.x + it.w / 2, VIEW.groundY + 1, it.w / 2, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(it.x + it.w / 2 - 10, VIEW.groundY - 1, 14, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.kind === 'haystack') {
        ctx.fillStyle = '#d8a04a';
        ctx.beginPath();
        ctx.moveTo(it.x, VIEW.groundY);
        ctx.quadraticCurveTo(it.x + 10, VIEW.groundY - it.h, it.x + it.w / 2, VIEW.groundY - it.h - 6);
        ctx.quadraticCurveTo(it.x + it.w - 10, VIEW.groundY - it.h, it.x + it.w, VIEW.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b57e2e';
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(it.x + 12 + i * 14, VIEW.groundY - 12 - (i % 2) * 18);
          ctx.lineTo(it.x + 18 + i * 14, VIEW.groundY - 30 - (i % 2) * 18);
          ctx.stroke();
        }
        if (!it.used) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText('HIDE ↓', it.x + 18, VIEW.groundY - it.h - 12);
        }
      }
    }

    // Particles on top.
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}
