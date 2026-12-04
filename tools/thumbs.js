#!/usr/bin/env node
// Covers for the gallery, made by the sketches themselves.
//
//   node tools/thumbs.js            the generators that have no cover yet
//   node tools/thumbs.js --all      every one of them again
//   node tools/thumbs.js p5js21 …   just these (a slug or its "p5jsN" start)
//   -j 3                            how many browsers at once (default 2)
//
// Starts the server on a free port, opens each sketch in headless Firefox as
// /<slug>/?cover=auto (plus the state in gallery.json's "thumb", if any) and
// waits: site/nav.js watches the sheet until it stops changing and posts it to
// /api/thumb/<slug>, which writes thumbs/<slug>.webp. Then Firefox is closed.

'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createServer, listen, listGenerators, thumbListeners } = require('../server.js');

const args = process.argv.slice(2);
const all = args.includes('--all');
let jobs = 2;
const ji = args.indexOf('-j');
if (ji >= 0) jobs = Math.max(1, Number(args[ji + 1]) || 2);
const only = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '-j');
const firefox = process.env.FIREFOX || 'firefox';
const TIMEOUT = 100000;

function waitForCover(slug) {
  return new Promise(resolve => {
    const fn = (s, bytes) => {
      if (s !== slug) return;
      thumbListeners.delete(fn);
      clearTimeout(timer);
      resolve(bytes);
    };
    const timer = setTimeout(() => { thumbListeners.delete(fn); resolve(0); }, TIMEOUT);
    thumbListeners.add(fn);
  });
}

async function cover(port, g) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-cover-'));
  fs.writeFileSync(path.join(profile, 'user.js'), [
    'user_pref("browser.shell.checkDefaultBrowser", false);',
    'user_pref("browser.sessionstore.resume_from_crash", false);',
    'user_pref("datareporting.policy.dataSubmissionEnabled", false);',
    'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);',
    'user_pref("browser.aboutwelcome.enabled", false);',
    'user_pref("app.update.enabled", false);',
  ].join('\n'));
  const url = `http://127.0.0.1:${port}/${g.slug}/?cover=auto${g.thumbState || ''}`;
  const t0 = Date.now();
  const done = waitForCover(g.slug);
  const ff = spawn(firefox, ['--headless', '--no-remote', '--profile', profile, '-width', '1600', '-height', '1050', url], {
    stdio: 'ignore',
  });
  ff.on('error', e => console.error(`  cannot start ${firefox}: ${e.message}`));
  const bytes = await done;
  ff.kill('SIGTERM');
  await new Promise(r => {
    const k = setTimeout(() => { ff.kill('SIGKILL'); r(); }, 4000);
    ff.once('exit', () => { clearTimeout(k); r(); });
  });
  fs.rmSync(profile, { recursive: true, force: true });
  const s = ((Date.now() - t0) / 1000).toFixed(1);
  if (bytes) console.log(`  ✓ ${g.slug.padEnd(38)} ${(bytes / 1024).toFixed(0).padStart(5)} kB  ${s} s`);
  else console.log(`  ✗ ${g.slug.padEnd(38)} no cover after ${s} s`);
  return bytes > 0;
}

(async () => {
  const server = createServer();
  const port = await listen(server, 0, '127.0.0.1');
  let gens = await listGenerators();
  if (only.length) {
    gens = gens.filter(g => only.some(o => g.slug === o || g.slug.startsWith(o + '-') || ('p5js' + g.num) === o));
  } else if (!all) {
    gens = gens.filter(g => !g.thumb);
  }
  if (!gens.length) {
    console.log('Every generator has a cover. --all makes them again.');
    server.close();
    return;
  }
  console.log(`\n  Covers for ${gens.length} generator(s), ${jobs} at a time\n`);
  const queue = gens.slice().reverse();
  let failed = 0;
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (queue.length) {
      const g = queue.pop();
      if (!(await cover(port, g))) failed++;
    }
  }));
  console.log(failed ? `\n  ${failed} failed\n` : '\n  done\n');
  server.close();
  process.exitCode = failed ? 1 : 0;
})();
