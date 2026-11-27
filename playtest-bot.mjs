// Gobble Dash — competent-bot playtest over CDP.
// Plays properly: jumps when a ground hazard is close ahead, hides in hay
// when the farmer is near, and reports survival + cause of each hit.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const PORT = 9224;
const URL = 'http://localhost:8080/';
const chrome = execFile(
  'google-chrome',
  [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--user-data-dir=/tmp/gobble-chrome-play2',
    `--remote-debugging-port=${PORT}`,
    '--window-size=1280,720',
    'about:blank',
  ],
  () => {},
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('CDP did not come up');
}

async function main() {
  const ws = new WebSocket(await getWsUrl());
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') {
      errors.push(`EXCEPTION: ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception?.description ?? ''}`);
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(`CONSOLE ERROR: ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) return { __error: r.result.exceptionDetails.text };
    return r.result?.result?.value;
  };
  const key = async (type, keyName, code, keyCode) => {
    await send('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  const press = async (keyName, code, keyCode) => {
    await key('keyDown', keyName, code, keyCode);
    await key('keyUp', keyName, code, keyCode);
  };
  const keyDown = (k, c, vc) => key('keyDown', k, c, vc);
  const keyUp = (k, c, vc) => key('keyUp', k, c, vc);

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  await sleep(2500);
  await press('Enter', 'Enter', 13);
  await sleep(300);

  // Bot loop: 40 seconds of play.
  let lastLives = 3;
  let lastState = 'play';
  let jumps = 0;
  let hides = 0;
  let upgradePicks = 0;
  const t0 = Date.now();
  let sprinting = false;
  while (Date.now() - t0 < 80000) {
    const s = await evalJs(`(() => { const g = window.__gobble; if (!g) return null;
      const ahead = g.hazards.items.filter(i => i.x > g.turkey.x - 10 && i.x < g.turkey.x + 260 && i.kind !== 'haystack')
        .map(i => ({ kind: i.kind, x: Math.round(i.x), state: i.state }));
      const hay = g.hazards.items.find(i => i.kind === 'haystack' && Math.abs(i.x + 42 - g.turkey.x) < 60 && !i.used);
      return { state: g.state, dist: +g.distance.toFixed(1), lives: g.lives, gap: +g.farmer.gap.toFixed(1),
        airborne: g.turkey.airborne, jumps: g.turkey.jumps, hidden: g.turkey.hidden, ahead, hay: !!hay, score: Math.floor(g.score), corn: g.corn }; })()`);
    if (!s) { console.log('no game'); break; }
    if (s.state === 'upgrade') {
      await press('2', 'Digit2', 50);
      upgradePicks++;
      await sleep(300);
      continue;
    }
    if (s.state === 'end') break;
    if (s.state !== 'play') { await sleep(200); continue; }
    if (s.lives < lastLives) {
      console.log(`HIT at ${s.dist}m lives ${lastLives}->${s.lives} gap ${s.gap} ahead=${JSON.stringify(s.ahead)}`);
      lastLives = s.lives;
    }
    // Hide when the farmer is very close and a haystack is near.
    if (s.gap < 4 && s.hay && !s.hidden) {
      await press('ArrowDown', 'ArrowDown', 40);
      hides++;
      await sleep(200);
      continue;
    }
    // Jump when a ground hazard is 40-130px ahead and we are grounded.
    // The floaty jump keeps the turkey above a fence top for ~0.7s; taking
    // off inside 130px puts the hazard under the arc, not under the landing.
    const ground = s.ahead.find((a) => ['fence', 'oven', 'pumpkin', 'puddle'].includes(a.kind));
    const knife = s.ahead.find((a) => a.kind === 'knife' && (a.state === 'dropping' || a.state === 'stuck'));
    if (!s.airborne && ground && ground.x - 170 < 130 && ground.x - 170 > 20) {
      await press(' ', 'Space', 32);
      jumps++;
    } else if (!s.airborne && knife && knife.x - 170 < 130 && knife.x - 170 > 20) {
      await press(' ', 'Space', 32);
      jumps++;
    } else if (s.airborne && s.jumps < 2 && ((ground && ground.x - 170 < 130) || (knife && knife.x - 170 < 130))) {
      // Double-jump: a second hazard is right behind the first.
      await press(' ', 'Space', 32);
      jumps++;
    }
    // Sprint when the farmer is far, ease off when he is close.
    if (s.gap > 20 && !sprinting) { await keyDown('ArrowRight', 'ArrowRight', 39); sprinting = true; }
    if (s.gap < 10 && sprinting) { await keyUp('ArrowRight', 'ArrowRight', 39); sprinting = false; }
    await sleep(60);
  }
  if (sprinting) await keyUp('ArrowRight', 'ArrowRight', 39);
  const final = await evalJs(`(() => { const g = window.__gobble; return { state: g.state, dist: +g.distance.toFixed(1), score: Math.floor(g.score), lives: g.lives, corn: g.corn, best: g.best, result: g.result }; })()`);
  console.log('FINAL:', JSON.stringify(final));
  console.log(`bot jumps=${jumps} hides=${hides} upgradePicks=${upgradePicks}`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync('/tmp/gobble-playtest2.jpg', Buffer.from(shot.result.data, 'base64'));
  console.log('errors:', errors.length ? errors : 'none');
  const ok = final && final.dist > 300 && errors.length === 0;
  console.log(ok ? 'BOT PLAYTEST PASS' : 'BOT PLAYTEST CHECK');
  ws.close();
  chrome.kill();
  process.exit(ok ? 0 : 1);
}

main().catch((e) => { console.error('PLAYTEST ERROR', e.message); chrome.kill(); process.exit(1); });
