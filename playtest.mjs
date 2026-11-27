// Gobble Dash — real-browser playtest over CDP (no dependencies).
// Launches headless Chrome, starts the game with the keyboard, plays a few
// seconds, and asserts the run actually advances. Usage: node playtest.mjs
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const PORT = 9223;
const URL = 'http://localhost:8080/';
const chrome = execFile(
  'google-chrome',
  [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--user-data-dir=/tmp/gobble-chrome-play',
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
  const consoleMsgs = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
      consoleMsgs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
    if (m.method === 'Runtime.exceptionThrown') {
      consoleMsgs.push(`EXCEPTION: ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception?.description ?? ''}`);
    }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result?.result?.value;
  };
  const key = async (type, keyName, code, keyCode) => {
    await send('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  const press = async (keyName, code, keyCode) => {
    await key('keyDown', keyName, code, keyCode);
    await key('keyUp', keyName, code, keyCode);
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  await sleep(2500);
  console.log('title state:', await evalJs(`window.__gobble && window.__gobble.state`));
  // Start the run with Enter, then play ~6s with jumps.
  await press('Enter', 'Enter', 13);
  await sleep(1000);
  console.log('after Enter:', await evalJs(`window.__gobble.state`));
  await press(' ', 'Space', 32);
  await sleep(1200);
  await press('ArrowUp', 'ArrowUp', 38);
  await sleep(1200);
  await press('ArrowRight', 'ArrowRight', 39);
  await sleep(2500);
  const snap = await evalJs(`(() => { const g = window.__gobble; return { state: g.state, distance: +g.distance.toFixed(1), score: Math.floor(g.score), lives: g.lives, corn: g.corn, farmerGap: +g.farmer.gap.toFixed(1), hazards: g.hazards.items.length }; })()`);
  console.log('PLAYTEST SNAPSHOT:', JSON.stringify(snap));
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync('/tmp/gobble-playtest.jpg', Buffer.from(shot.result.data, 'base64'));
  console.log('console errors/warnings:', consoleMsgs.length ? consoleMsgs : 'none');
  const ok = snap && snap.state === 'play' && snap.distance > 20 && snap.score > 0 && consoleMsgs.length === 0;
  console.log(ok ? 'PLAYTEST PASS' : 'PLAYTEST FAIL');
  ws.close();
  chrome.kill();
  process.exit(ok ? 0 : 1);
}

main().catch((e) => { console.error('PLAYTEST ERROR', e.message); chrome.kill(); process.exit(1); });
