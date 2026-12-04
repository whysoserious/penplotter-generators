// Load a page in headless Firefox and report what a person would see.
//
//   node tools/check.mjs <url> [out.png] [waitMs] [js-expression] [w,h]
//
//   node tools/check.mjs http://127.0.0.1:8080/p5js28/ - 4000 \
//     '!!window.p5 && document.querySelector("canvas").width'
//
// Speaks WebDriver BiDi over Node's built-in WebSocket (Node 22), so nothing to
// install. Prints the value of the expression, then everything the page wrote to
// the console ("CONSOLE: clean" when nothing). "-" for out.png skips the screenshot.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, out, waitMs = '4000', expr = '', size = '1440,900'] = process.argv.slice(2);
const [W, H] = size.split(',').map(Number);
const port = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'bidi-'));
const ff = spawn('firefox', ['--headless', '--no-remote', '--profile', prof, `--remote-debugging-port=${port}`, '-width', String(W), '-height', String(H)], { stdio: ['ignore', 'ignore', 'pipe'] });
await new Promise(r => { ff.stderr.on('data', d => { if (String(d).includes('WebDriver BiDi listening')) r(); }); });
const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'log.entryAdded') logs.push(`[${m.params.level}] ${m.params.text}`);
});
const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await cmd('session.new', { capabilities: {} });
await cmd('session.subscribe', { events: ['log.entryAdded'] });
const tree = await cmd('browsingContext.getTree', {});
const ctx = tree.result.contexts[0].context;
await cmd('browsingContext.setViewport', { context: ctx, viewport: { width: W, height: H } });
await cmd('browsingContext.navigate', { context: ctx, url, wait: 'complete' });
await new Promise(r => setTimeout(r, Number(waitMs)));
if (expr) {
  const r = await cmd('script.evaluate', { expression: expr, target: { context: ctx }, awaitPromise: true });
  console.log('EVAL:', JSON.stringify(r.result?.result?.value ?? r.result ?? r.error ?? r));
}
if (out && out !== '-') {
  const s = await cmd('browsingContext.captureScreenshot', { context: ctx });
  fs.writeFileSync(out, Buffer.from(s.result.data, 'base64'));
}
console.log('CONSOLE:', logs.length ? '\n' + logs.join('\n') : 'clean');
ff.kill('SIGKILL');
fs.rmSync(prof, { recursive: true, force: true });
process.exit(0);
