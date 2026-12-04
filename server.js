#!/usr/bin/env node
// The generators, served.
//
//   node server.js            → http://127.0.0.1:8080
//   PORT=9000 node server.js  → another port
//   HOST=0.0.0.0 node server.js → reachable from the rest of the network
//
// No dependencies, nothing to build. The sketches stay plain files on disk; this
// only serves them and adds three things around them:
//
//   /                      the gallery: every generator with a picture it made
//   /<slug>/               a generator under a short name, e.g. /p5js21-swelling-lines/
//                          (/p5js21/ redirects there; the old "p5js21 - swelling lines/
//                          index.html" paths keep working, hash and all)
//   /site/…                the gallery's files and the theme every sketch wears
//   GET  /api/generators   the list the gallery is drawn from
//   POST /api/thumb/<slug> a picture for the gallery, sent by the sketch page itself
//                          (the "Use as cover" button, or tools/thumbs.js)

'use strict';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { execFile } = require('child_process');

const ROOT = __dirname;
const THUMBS = path.join(ROOT, 'thumbs');
const META_FILE = path.join(ROOT, 'gallery.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

// ---------------------------------------------------------------------------
// The generators: every "p5jsN - name/" directory with an index.html, and the
// few sketches that are a single HTML file at the top.
// ---------------------------------------------------------------------------

function slugify(name) {
  return name
    .replace(/\.html$/i, '')
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function readTitle(html) {
  const m = html.match(/<title>([^<]*)<\/title>/i);
  return m ? m[1].trim() : '';
}

// the first paragraph of a README, without the "A pen-plotter generator of" every
// one of them opens with
function readAbout(md) {
  const paras = md.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const first = paras.find(p => !p.startsWith('#'));
  if (!first) return '';
  let s = first.replace(/\s+/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '');
  s = s.replace(/^A pen-plotter generator( that| of)?[:,]?\s*/i, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// when a generator was begun: the first commit of its sketch, followed through renames
const dates = new Map();
function gitDate(rel) {
  if (dates.has(rel)) return dates.get(rel);
  const p = new Promise(resolve => {
    execFile('git', ['log', '--follow', '--format=%cs', '--', rel], { cwd: ROOT }, (err, out) => {
      const lines = err ? [] : out.trim().split('\n').filter(Boolean);
      resolve(lines.length ? lines[lines.length - 1] : '');
    });
  });
  dates.set(rel, p);
  return p;
}

let cache = null;
let cacheAt = 0;

async function listGenerators() {
  if (cache && Date.now() - cacheAt < 3000) return cache;
  let meta = {};
  try { meta = JSON.parse(await fsp.readFile(META_FILE, 'utf8')); } catch (e) { /* none */ }

  const entries = await fsp.readdir(ROOT, { withFileTypes: true });
  const gens = [];
  for (const e of entries) {
    if (e.name.startsWith('.')) continue;
    let dir = null, file = null;
    if (e.isDirectory() && /^p5js\d+/.test(e.name)) {
      if (!fs.existsSync(path.join(ROOT, e.name, 'index.html'))) continue;
      dir = e.name;
      file = path.join(e.name, 'index.html');
    } else if (e.isFile() && /\.html$/i.test(e.name)) {
      file = e.name;
    } else continue;

    const slug = slugify(dir || e.name);
    const num = (e.name.match(/^p5js(\d+)/) || [])[1];
    const html = await fsp.readFile(path.join(ROOT, file), 'utf8').catch(() => '');
    let about = '';
    if (dir) {
      const md = await fsp.readFile(path.join(ROOT, dir, 'README.md'), 'utf8').catch(() => '');
      about = readAbout(md);
    }
    const m = meta[slug] || meta[num !== undefined ? 'p5js' + num : slug] || {};
    const thumb = fs.existsSync(path.join(THUMBS, slug + '.webp'));
    let thumbAt = 0;
    if (thumb) thumbAt = Math.round(fs.statSync(path.join(THUMBS, slug + '.webp')).mtimeMs);
    gens.push({
      slug,
      num: num !== undefined ? Number(num) : null,
      title: m.title || readTitle(html) || (dir || e.name),
      about: m.about || about,
      tags: m.tags || [],
      single: !dir,
      readme: dir && fs.existsSync(path.join(ROOT, dir, 'README.md')) ? `/${slug}/README.md` : null,
      href: `/${slug}/`,
      thumb: thumb ? `/thumbs/${slug}.webp?v=${thumbAt}` : null,
      thumbState: m.thumb || '',
      path: dir || e.name,
      date: await gitDate(dir ? path.join(dir, fs.existsSync(path.join(ROOT, dir, 'sketch.js')) ? 'sketch.js' : 'index.html') : e.name),
    });
  }
  gens.sort((a, b) => (b.num ?? -1) - (a.num ?? -1) || a.title.localeCompare(b.title));
  cache = gens;
  cacheAt = Date.now();
  return gens;
}

async function findBySlug(slug) {
  const gens = await listGenerators();
  return gens.find(g => g.slug === slug)
    || gens.find(g => g.num !== null && slug === 'p5js' + g.num);
}

// ---------------------------------------------------------------------------
// Serving files
// ---------------------------------------------------------------------------

function send(res, code, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache', ...extra });
  res.end(body);
}

async function sendFile(req, res, abs) {
  // never outside the repository, never into .git
  const rel = path.relative(ROOT, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(p => p.startsWith('.'))) {
    return send(res, 403, 'Forbidden');
  }
  let st;
  try { st = await fsp.stat(abs); } catch (e) { return send(res, 404, 'Not found'); }
  if (st.isDirectory()) {
    if (!req.url.split('?')[0].endsWith('/')) {
      const [p, q] = req.url.split('?');
      return send(res, 301, '', undefined, { Location: p + '/' + (q ? '?' + q : '') });
    }
    abs = path.join(abs, 'index.html');
    try { st = await fsp.stat(abs); } catch (e) { return send(res, 404, 'Not found'); }
  }
  const etag = `"${st.size.toString(16)}-${Math.round(st.mtimeMs).toString(16)}"`;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' });
    return res.end();
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream',
    'Content-Length': st.size,
    'Cache-Control': 'no-cache',
    ETag: etag,
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(abs).pipe(res);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let n = 0;
    req.on('data', c => {
      n += c.length;
      if (n > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const thumbListeners = new Set();

async function saveThumb(req, res, slug) {
  const g = await findBySlug(slug);
  if (!g) return send(res, 404, 'No such generator');
  const addr = req.socket.remoteAddress || '';
  if (!/^(::1|127\.|::ffff:127\.)/.test(addr)) return send(res, 403, 'Covers are set from this machine only');
  let buf;
  try { buf = await readBody(req, 12 * 1024 * 1024); } catch (e) { return send(res, 413, 'Too large'); }
  // a WebP is RIFF....WEBP
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return send(res, 400, 'Expected a WebP image');
  }
  await fsp.mkdir(THUMBS, { recursive: true });
  await fsp.writeFile(path.join(THUMBS, g.slug + '.webp'), buf);
  cache = null;
  for (const fn of thumbListeners) fn(g.slug, buf.length);
  send(res, 200, JSON.stringify({ ok: true, slug: g.slug, bytes: buf.length }), MIME['.json']);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  let p;
  try { p = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, 'Bad path'); }

  if (p === '/' || p === '/index.html') return sendFile(req, res, path.join(ROOT, 'site', 'index.html'));
  if (p === '/favicon.ico') return sendFile(req, res, path.join(ROOT, 'site', 'favicon.svg'));
  if (p === '/api/generators') {
    return send(res, 200, JSON.stringify(await listGenerators()), MIME['.json']);
  }
  const t = p.match(/^\/api\/thumb\/([a-z0-9-]+)$/);
  if (t && req.method === 'POST') return saveThumb(req, res, t[1]);

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

  // /<slug>/… → the generator's own directory (or its single file)
  const m = p.match(/^\/([a-z0-9-]+)(\/.*)?$/);
  if (m && !['site', 'thumbs', 'api'].includes(m[1])) {
    const g = await findBySlug(m[1]);
    if (g) {
      if (g.slug !== m[1] || m[2] === undefined) {
        return send(res, 302, '', undefined, { Location: `/${g.slug}${m[2] || '/'}${url.search}` });
      }
      if (g.single) {
        if (m[2] === '/' || m[2] === '/index.html') return sendFile(req, res, path.join(ROOT, g.path));
        return send(res, 404, 'Not found');
      }
      return sendFile(req, res, path.join(ROOT, g.path, m[2]));
    }
  }

  // anything else exactly as it lies on disk — the old "p5jsN - name/index.html" links
  return sendFile(req, res, path.join(ROOT, p));
}

function createServer() {
  return http.createServer((req, res) => {
    handle(req, res).catch(err => {
      console.error(err);
      if (!res.headersSent) send(res, 500, 'Server error');
      else res.end();
    });
  });
}

function listen(server, port, host) {
  return new Promise((resolve, reject) => {
    const tryPort = (p, left) => {
      server.once('error', err => {
        if (err.code === 'EADDRINUSE' && left > 0) tryPort(p + 1, left - 1);
        else reject(err);
      });
      server.listen(p, host, () => resolve(server.address().port));
    };
    tryPort(port, port === 0 ? 0 : 10);
  });
}

module.exports = { createServer, listen, listGenerators, thumbListeners };

if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 8080);
  const server = createServer();
  listen(server, port, host).then(async p => {
    const shown = host === '0.0.0.0' || host === '::' ? 'localhost' : host;
    const gens = await listGenerators();
    console.log(`\n  Pen-plotter generators — ${gens.length} of them\n\n  http://${shown}:${p}/\n`);
    if (p !== port) console.log(`  (port ${port} was taken)\n`);
  }, err => {
    console.error(err.message);
    process.exit(1);
  });
}
