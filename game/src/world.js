// Gobble Dash — parallax scenery: sky, sun, farm, barn, kitchen.
// One job: the world the turkey runs through, per stage.
import { VIEW, STAGES } from './config.js';

export class World {
  constructor() {
    this.scroll = 0; // total world px scrolled
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      this.clouds.push({ x: (i * 173) % 1100, y: 34 + (i % 3) * 34, s: 0.7 + (i % 3) * 0.3 });
    }
    this.trees = [];
    for (let i = 0; i < 12; i++) {
      this.trees.push({ x: i * 137 + 40, h: 60 + (i % 3) * 22 });
    }
  }

  update(dt, scrollPx) {
    this.scroll += scrollPx;
    for (const c of this.clouds) {
      c.x -= (scrollPx * 0.12 + dt * 6);
      if (c.x < -140) c.x += 1240;
    }
    for (const tr of this.trees) {
      tr.x -= scrollPx * 0.55;
      if (tr.x < -90) tr.x += 12 * 137;
    }
  }

  draw(ctx, stage, distance) {
    const W = VIEW.w;
    const H = VIEW.h;
    // Sky gradient.
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0, stage.sky[0]);
    sky.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sun.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(830, 74, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,196,0.35)';
    ctx.beginPath();
    ctx.arc(830, 74, 52, 0, Math.PI * 2);
    ctx.fill();

    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 42 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 26 * c.s, c.y + 4, 30 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hills.
    ctx.fillStyle = 'rgba(122,90,46,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, 400);
    ctx.quadraticCurveTo(240, 330, 520, 392);
    ctx.quadraticCurveTo(760, 340, 960, 396);
    ctx.lineTo(960, 452);
    ctx.lineTo(0, 452);
    ctx.closePath();
    ctx.fill();

    if (stage.id === 'farmyard') this.drawFarmyard(ctx);
    else if (stage.id === 'barn') this.drawBarn(ctx);
    else this.drawKitchen(ctx);

    // Trees (mid-ground, parallax).
    for (const tr of this.trees) {
      if (stage.id === 'kitchen') continue; // indoors: no trees
      ctx.fillStyle = '#6e4522';
      ctx.fillRect(tr.x - 4, 452 - tr.h * 0.45, 8, tr.h * 0.45);
      ctx.fillStyle = '#c96a2e';
      ctx.beginPath();
      ctx.arc(tr.x, 452 - tr.h * 0.55, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8935a';
      ctx.beginPath();
      ctx.arc(tr.x - 12, 452 - tr.h * 0.55 - 12, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, VIEW.groundY, W, H - VIEW.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, VIEW.groundY, W, 10);
    // Ground texture ticks scrolling with the world.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    const off = this.scroll % 64;
    for (let x = -off; x < W; x += 64) {
      ctx.fillRect(x, VIEW.groundY + 22, 26, 4);
      ctx.fillRect(x + 32, VIEW.groundY + 52, 20, 4);
    }

    // Distance progress ribbon at the very top (thin, under the HUD).
    const p = Math.min(1, distance / 1000);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, W, 6);
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(0, 0, W * p, 6);
  }

  drawFarmyard(ctx) {
    // Fence line + farmhouse silhouette in the distance.
    ctx.fillStyle = '#a8763e';
    for (let x = 20; x < 960; x += 90) {
      ctx.fillRect(x, 396, 8, 56);
    }
    ctx.fillRect(0, 408, 960, 6);
    ctx.fillRect(0, 428, 960, 6);
    // Farmhouse.
    ctx.fillStyle = '#b5522e';
    ctx.fillRect(620, 330, 150, 90);
    ctx.fillStyle = '#6e2f1d';
    ctx.beginPath();
    ctx.moveTo(606, 332);
    ctx.lineTo(695, 286);
    ctx.lineTo(784, 332);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(648, 362, 22, 24);
    ctx.fillRect(716, 362, 22, 24);
  }

  drawBarn(ctx) {
    // Big red barn + silo.
    ctx.fillStyle = '#8f2f22';
    ctx.fillRect(90, 300, 220, 152);
    ctx.fillStyle = '#6e2118';
    ctx.beginPath();
    ctx.moveTo(80, 302);
    ctx.quadraticCurveTo(200, 236, 320, 302);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(90, 376);
    ctx.lineTo(310, 376);
    ctx.moveTo(200, 300);
    ctx.lineTo(200, 452);
    ctx.stroke();
    // Silo.
    ctx.fillStyle = '#b9c0c4';
    ctx.fillRect(700, 280, 70, 172);
    ctx.fillStyle = '#8f979c';
    ctx.beginPath();
    ctx.ellipse(735, 280, 35, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawKitchen(ctx) {
    // Indoors: back wall, window with the farm outside, hanging pans.
    ctx.fillStyle = '#7a4a35';
    ctx.fillRect(0, 0, 960, 452);
    ctx.fillStyle = '#f7c873';
    ctx.fillRect(60, 60, 150, 120);
    ctx.fillStyle = '#8fb8d8';
    ctx.fillRect(70, 70, 130, 100);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(70, 140, 130, 30);
    ctx.strokeStyle = '#5d3a28';
    ctx.lineWidth = 6;
    ctx.strokeRect(60, 60, 150, 120);
    ctx.beginPath();
    ctx.moveTo(135, 70);
    ctx.lineTo(135, 170);
    ctx.moveTo(70, 120);
    ctx.lineTo(200, 120);
    ctx.stroke();
    // Hanging pans.
    for (let i = 0; i < 4; i++) {
      const x = 330 + i * 90;
      ctx.strokeStyle = '#3d3d3d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 66);
      ctx.stroke();
      ctx.fillStyle = '#4a4a4a';
      ctx.beginPath();
      ctx.arc(x, 84, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#666';
      ctx.beginPath();
      ctx.arc(x, 84, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    // Thanksgiving table with a (mercifully empty) platter.
    ctx.fillStyle = '#5d3a28';
    ctx.fillRect(640, 380, 260, 72);
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.ellipse(770, 378, 74, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('SAVE ROOM FOR PIE', 800, 352);
  }
}
