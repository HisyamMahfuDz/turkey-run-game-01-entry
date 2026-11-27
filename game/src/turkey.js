// Gobble Dash — the turkey: drawing, physics, hiding.
// One job: everything about the player bird.
import { PLAYER, VIEW } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.y = VIEW.groundY; // feet on the ground
    this.vy = 0;
    this.jumps = 0;
    this.ducking = false;
    this.hidden = false; // inside a haystack
    this.hideTimer = 0;
    this.invuln = 0; // seconds of post-hit mercy
    this.stumble = 0; // seconds of slowed running after a hit
    this.runPhase = 0; // leg animation clock
    this.flap = 0; // wing flap on jump
  }

  get x() {
    return PLAYER.x;
  }

  get airborne() {
    return this.y < VIEW.groundY - 1;
  }

  get speedMultiplier() {
    let m = 1;
    if (this.stumble > 0) m *= PLAYER.stumbleSlow;
    if (this.ducking && !this.airborne) m *= 0.55;
    return m;
  }

  jump(sfx) {
    if (this.hidden) return;
    if (this.jumps < 2) {
      this.vy = this.jumps === 0 ? -PLAYER.jumpSpeed : -PLAYER.doubleJumpSpeed;
      this.jumps++;
      this.flap = 0.28;
      this.ducking = false;
      if (sfx) sfx.jump();
    }
  }

  update(dt, input) {
    this.runPhase += dt * (this.airborne ? 6 : 13);
    if (this.flap > 0) this.flap -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.stumble > 0) this.stumble -= dt;
    if (this.hideTimer > 0) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.hidden = false;
    }
    // Vertical physics.
    this.vy += PLAYER.gravity * dt;
    this.y += this.vy * dt;
    if (this.y >= VIEW.groundY) {
      this.y = VIEW.groundY;
      this.vy = 0;
      this.jumps = 0;
    }
    this.ducking = input.isHeld('ArrowDown', 's') && !this.airborne && !this.hidden;
  }

  hide(seconds) {
    this.hidden = true;
    this.hideTimer = seconds;
    this.ducking = false;
  }

  hit() {
    if (this.invuln > 0 || this.hidden) return false;
    this.invuln = 1.4;
    this.stumble = 0.9;
    return true;
  }

  // Canvas-drawn turkey: brown body, fanned tail, red wattle, beak.
  draw(ctx, t) {
    const x = this.x;
    const top = this.y - PLAYER.h;
    const bob = this.airborne ? 0 : Math.sin(this.runPhase * 2) * 2;
    const blink = this.invuln > 0 && Math.floor(t * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;

    ctx.save();
    ctx.translate(x, top + bob);

    // Tail fan (behind the body).
    const tailSpread = this.airborne ? 0.9 : 1.15;
    for (let i = -2; i <= 2; i++) {
      const ang = (i * 0.32 * tailSpread) - Math.PI / 2;
      ctx.save();
      ctx.translate(-14, 26);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = i % 2 === 0 ? '#8a5a2e' : '#a06a35';
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8a04a';
      ctx.beginPath();
      ctx.ellipse(0, -30, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = '#7c4a21';
    ctx.beginPath();
    ctx.ellipse(0, 26, 24, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belly patch.
    ctx.fillStyle = '#a8763e';
    ctx.beginPath();
    ctx.ellipse(4, 32, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing (flaps when jumping).
    const flapAng = this.airborne ? -0.9 + Math.sin(this.flap * 30) * 0.3 : Math.sin(this.runPhase * 2) * 0.15;
    ctx.save();
    ctx.translate(-4, 20);
    ctx.rotate(flapAng);
    ctx.fillStyle = '#5d3517';
    ctx.beginPath();
    ctx.ellipse(-8, 4, 14, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck + head.
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(14, -6, 9, 18);
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.arc(19, -10, 10, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(27, -12);
    ctx.lineTo(38, -8);
    ctx.lineTo(27, -5);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(26, -2, 3.5, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(21, -13, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(22, -14, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Legs (running scissor when grounded).
    if (!this.airborne) {
      const s = Math.sin(this.runPhase * 2) * 7;
      ctx.strokeStyle = '#e8a13c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, 46);
      ctx.lineTo(-6 + s, 52);
      ctx.moveTo(6, 46);
      ctx.lineTo(6 - s, 52);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#e8a13c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, 46);
      ctx.lineTo(-10, 52);
      ctx.moveTo(6, 46);
      ctx.lineTo(10, 52);
      ctx.stroke();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
