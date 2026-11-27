// Gobble Dash — HUD, title screen, upgrade choice and end screens.
// One job: every word and panel the player reads.
import { VIEW, UPGRADES, RUN } from './config.js';

export function drawHud(ctx, state) {
  const { score, distance, lives, maxLives, stage, farmerGap, spotted, corn, muted } = state;
  const W = VIEW.w;

  // Top bar.
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  ctx.fillRect(0, 10, W, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${score}`, 16, 32);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`🌽 ${corn}`, 190, 32);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${stage.name}  •  ${Math.floor(distance)}m / ${RUN.escapeDistance}m to the WOODS`, W / 2, 30);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('MISSION: reach the woods — dodge the oven, the knives and the farmer', W / 2, 50);

  // Hearts.
  ctx.textAlign = 'left';
  for (let i = 0; i < maxLives; i++) {
    ctx.font = '20px sans-serif';
    ctx.fillText(i < lives ? '❤' : '♡', W - 108 + i * 26, 33);
  }
  ctx.font = '12px sans-serif';
  ctx.fillStyle = muted ? '#bbb' : '#fff';
  ctx.fillText(muted ? 'MUTED (M)' : 'SOUND ON (M)', W - 118, 54);

  // Farmer proximity meter (bottom-left).
  const gapFrac = Math.max(0, Math.min(1, farmerGap / 46));
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  ctx.fillRect(14, 486, 250, 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('FARMER', 22, 502);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(84, 492, 160, 12);
  ctx.fillStyle = spotted ? '#e74c3c' : '#e8a13c';
  ctx.fillRect(84, 492, 160 * (1 - gapFrac), 12);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.fillText(spotted ? 'SPOTTED! RUN!' : `${farmerGap.toFixed(1)}m behind`, 84, 518);

  // Controls hint (bottom-right).
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '12px sans-serif';
  ctx.fillText('↑/SPACE jump (×2) • ↓ hide in hay • ←/→ pace • R restart', W - 14, 500);
  ctx.fillText('Click a button or press the key — mouse works too', W - 14, 518);
  ctx.textAlign = 'left';

  // SPOTTED flash banner.
  if (spotted) {
    const a = 0.5 + 0.4 * Math.sin(Date.now() / 90);
    ctx.fillStyle = `rgba(192,57,43,${a.toFixed(2)})`;
    ctx.fillRect(0, 70, W, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ SPOTTED! THE FARMER IS RIGHT BEHIND YOU ⚠', W / 2, 91);
    ctx.textAlign = 'left';
  }
}

export function drawTitle(ctx, t) {
  const W = VIEW.w;
  const H = VIEW.h;
  ctx.fillStyle = 'rgba(20,10,4,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';

  // Title.
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GOBBLE DASH', W / 2, 128);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('A Thanksgiving Breakout', W / 2, 164);

  // Story panel.
  ctx.fillStyle = 'rgba(20,12,6,0.72)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 330, 188, 660, 108, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '16px sans-serif';
  ctx.fillText('Dinner is at six. You are the main course.', W / 2, 216);
  ctx.fillText('Outrun the farmer, dodge the oven and the carving knives,', W / 2, 242);
  ctx.fillText('and make it 1000m to the woods. Hide in the hay when he gets close.', W / 2, 268);

  // Mission + controls.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('MISSION: ESCAPE TO THE WOODS — 1000m', W / 2, 330);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('↑ / SPACE jump (double-jump)   •   ↓ hide in haystack   •   ← / → set the pace', W / 2, 358);
  ctx.fillStyle = '#fff';
  ctx.fillText('Eat corn for points. Three hearts. One farmer. Zero mercy.', W / 2, 384);

  // Start button (pulsing).
  const pulse = 1 + 0.04 * Math.sin(t * 4);
  ctx.save();
  ctx.translate(W / 2, 448);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.roundRect(-130, -26, 260, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  START THE RUN', 0, 8);
  ctx.restore();
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('or press ENTER / SPACE', W / 2, 496);
  ctx.textAlign = 'left';
}

export function drawUpgrade(ctx, state) {
  const W = VIEW.w;
  ctx.fillStyle = 'rgba(20,10,4,0.6)';
  ctx.fillRect(0, 0, W, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${state.clearedStageName || state.stage.name} CLEARED!`, W / 2, 96);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText(`+${RUN.stageUpBonus} points — pick one boost before the ${state.nextStageName}:`, W / 2, 128);

  const bw = 240;
  const bh = 190;
  const gap = 24;
  const x0 = W / 2 - (bw * 3 + gap * 2) / 2;
  UPGRADES.forEach((u, i) => {
    const x = x0 + i * (bw + gap);
    const y = 170;
    const hov = state.mouse.x > x && state.mouse.x < x + bw && state.mouse.y > y && state.mouse.y < y + bh;
    ctx.fillStyle = hov ? '#fff3c4' : '#fff';
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`PRESS ${u.key}`, x + bw / 2, y + 30);
    ctx.fillStyle = '#222';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(u.name, x + bw / 2, y + 66);
    ctx.font = '14px sans-serif';
    wrapText(ctx, u.blurb, x + bw / 2, y + 100, bw - 28, 19);
    ctx.fillStyle = '#8a5a2e';
    ctx.font = '28px sans-serif';
    ctx.fillText(i === 0 ? '🛡' : i === 1 ? '🧲' : '👢', x + bw / 2, y + 168);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '14px sans-serif';
  ctx.fillText('Click a card or press 1 / 2 / 3', W / 2, 410);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, result) {
  const W = VIEW.w;
  const escaped = result.won;
  ctx.fillStyle = escaped ? 'rgba(20,60,20,0.62)' : 'rgba(60,10,4,0.62)';
  ctx.fillRect(0, 0, W, VIEW.h);
  ctx.textAlign = 'center';

  ctx.fillStyle = escaped ? '#8dff9a' : '#ff8a7a';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', W / 2, 130);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(
    escaped
      ? 'You made it to the woods. Dinner is cancelled — for you, anyway.'
      : 'The farmer got you. The oven was already warm.',
    W / 2,
    170,
  );

  // Stats panel.
  ctx.fillStyle = 'rgba(20,12,6,0.72)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 240, 200, 480, 130, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`FINAL SCORE  ${result.score}`, W / 2, 238);
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText(`Distance: ${Math.floor(result.distance)}m of 1000m   •   Corn: ${result.corn}`, W / 2, 272);
  ctx.fillText(`Best: ${result.best}m   •   Stage reached: ${result.stageName}`, W / 2, 300);

  // Restart button.
  const pulse = 1 + 0.04 * Math.sin(Date.now() / 240);
  ctx.save();
  ctx.translate(W / 2, 392);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.roundRect(-130, -26, 260, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('↻  RUN AGAIN', 0, 8);
  ctx.restore();
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('or press R / ENTER', W / 2, 452);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lh));
}
