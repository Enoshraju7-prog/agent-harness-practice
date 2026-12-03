// Drive headless Chrome over the DevTools protocol (no packages) and screenshot
// the File Organizer flow: question card, approval card, activity, result, memory reuse.
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';

const OUT = process.argv[2];
const APP = 'http://localhost:3999';
await mkdir(OUT, { recursive: true });
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--remote-debugging-port=9333', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=${process.env.TMPDIR ?? '/tmp'}/cdp-profile-organizer`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  target = await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' }).then(r => r.json()).catch(() => null);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let nextId = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const id = ++nextId; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const waitFor = async (expr, ms = 30000) => { for (let t = 0; t < ms; t += 200) { if (await js(expr)) return; await sleep(200); } throw Error('timeout: ' + expr); };

async function shot(name, selectorOrRect) {
  await js(`window.scrollTo(0, 0); document.getElementById('expand-style') || document.head.insertAdjacentHTML('beforeend', '<style id="expand-style">.activity{max-height:none!important;overflow:visible!important}</style>')`);
  await sleep(150);
  let clip;
  if (typeof selectorOrRect === 'string') {
    clip = await js(`(() => { const r = document.querySelector(${JSON.stringify(selectorOrRect)}).getBoundingClientRect();
      return { x: Math.max(0, r.x - 16), y: Math.max(0, r.y - 16), width: r.width + 32, height: r.height + 32, scale: 1 }; })()`);
  } else if (selectorOrRect) clip = { ...selectorOrRect, scale: 1 };
  else {
    const h = await js('document.documentElement.scrollHeight');
    clip = { x: 0, y: 0, width: 1280, height: h, scale: 1 };
  }
  const { result } = await send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
  await writeFile(`${OUT}/${name}.png`, Buffer.from(result.data, 'base64'));
  console.log('saved', name, Math.round(clip.width), 'x', Math.round(clip.height));
}

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: APP });
await waitFor(`document.getElementById('model')?.textContent.includes('Mock')`);
await shot('01-app-start', { x: 0, y: 0, width: 1280, height: 520 });

// Run 1: test_downloads -> question -> approvals
await js(`document.getElementById('organize').click()`);
await waitFor(`!!document.querySelector('.question .buttons button')`);
await sleep(600);
await shot('02-question-card', 'section.card');
await js(`[...document.querySelectorAll('.question button')].find(b => b.textContent === 'Family').click()`);
await waitFor(`!!document.querySelector('[data-approval] .buttons button:not([disabled])')`);
await sleep(600);
await shot('03-approval-card', 'section.card');
// Approve every Confidential move except dev-signing.key, which we deny.
for (let i = 0; i < 80; i++) {
  const state = await js(`(() => {
    if (document.querySelector('#tree:not(.muted)')) return 'done';
    const card = [...document.querySelectorAll('[data-approval]')].find(c => c.querySelector('.buttons button:not([disabled])'));
    if (!card) return 'wait';
    const deny = card.textContent.includes('dev-signing.key');
    [...card.querySelectorAll('button')].find(b => b.textContent === (deny ? 'Deny' : 'Approve')).click();
    return deny ? 'denied' : 'approved';
  })()`);
  if (state === 'done') break;
  await sleep(state === 'wait' ? 400 : 700);
}
await waitFor(`!!document.querySelector('#tree:not(.muted)')`);
await sleep(500);
await shot('04-full-run', null);
await shot('05-approvals-resolved', '#approvals');
await shot('06-result', '.side');
// Crop of the activity list around the guardrail rows.
const rect = await js(`(() => {
  const a = document.querySelector('#activity').getBoundingClientRect();
  const first = document.querySelector('#activity li.memory').getBoundingClientRect();
  const blocked = [...document.querySelectorAll('#activity li.blocked')].pop().getBoundingClientRect();
  return { x: a.x - 16, y: first.y - 60, width: a.width + 32, height: Math.min(blocked.bottom + 380, a.bottom) - first.y + 60 };
})()`);
await shot('07-activity-agent', rect);
const red = await js(`(() => {
  const rows = [...document.querySelectorAll('#activity li')];
  const i = rows.findIndex(li => li.textContent.includes('my-api-keys.txt') && li.querySelector('.shield'));
  const a = document.querySelector('#activity').getBoundingClientRect();
  const top = rows[i - 1].getBoundingClientRect(), bottom = rows[Math.min(i + 6, rows.length - 1)].getBoundingClientRect();
  return { x: a.x - 16, y: top.y - 8, width: a.width + 32, height: bottom.bottom - top.y + 16 };
})()`);
await shot('09-redaction', red);

// Run 2: test_temp1 should reuse the saved preference (no question).
await js(`document.getElementById('directory').value = 'test_temp1/'; document.getElementById('organize').click()`);
await sleep(1500);
await waitFor(`!!document.querySelector('#tree:not(.muted)')`, 60000);
await sleep(500);
await shot('08-memory-reused', null);
const summary = await js(`({ questions: document.querySelectorAll('.question').length, answer: document.getElementById('answer').textContent, tree: document.getElementById('tree').textContent })`);
console.log(JSON.stringify(summary, null, 1));
ws.close(); chrome.kill();
