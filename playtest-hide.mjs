// Gobble Dash — hide-mechanic test over CDP.
// Forces the farmer close, drops a haystack at the turkey, presses Down,
// and asserts the turkey hides and the farmer switches to search.
import { execFile } from 'node:child_process';

const PORT = 9225;
const URL = 'http://localhost:8080/';
const chrome = execFile(
  'google-chrome',
  [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--user-data-dir=/tmp/gobble-chrome-hide',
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
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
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
  const press = async (keyName, code, keyCode) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: keyName, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: keyName, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  await sleep(2500);
  await press('Enter', 'Enter', 13);
  await sleep(500);
  // Force the situation: farmer almost caught us, haystack at the turkey.
  await evalJs(`(() => { const g = window.__gobble; g.farmer.gap = 3.2;
    g.hazards.items.push({ kind: 'haystack', x: g.turkey.x - 20, y: 452, w: 84, h: 74, vy: 0, state: 'hide', passed: false, used: false });
    return true; })()`);
  const gapBefore = await evalJs(`window.__gobble.farmer.gap`);
  await press('ArrowDown', 'ArrowDown', 40);
  await sleep(400);
  const after = await evalJs(`(() => { const g = window.__gobble; return { hidden: g.turkey.hidden, farmerState: g.farmer.state, gap: +g.farmer.gap.toFixed(2) }; })()`);
  console.log('gapBefore:', gapBefore, 'after hide:', JSON.stringify(after));
  await sleep(1800);
  const later = await evalJs(`(() => { const g = window.__gobble; return { hidden: g.turkey.hidden, farmerState: g.farmer.state, gap: +g.farmer.gap.toFixed(2), state: g.state }; })()`);
  console.log('after search ends:', JSON.stringify(later));
  const ok = after.hidden === true && after.farmerState === 'search' && after.gap > gapBefore && later.hidden === false && errors.length === 0;
  console.log('errors:', errors.length ? errors : 'none');
  console.log(ok ? 'HIDE TEST PASS' : 'HIDE TEST FAIL');
  ws.close();
  chrome.kill();
  process.exit(ok ? 0 : 1);
}
main().catch((e) => { console.error('HIDE TEST ERROR', e.message); chrome.kill(); process.exit(1); });
