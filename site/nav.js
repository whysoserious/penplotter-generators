// The bar over every sketch, and the cover the gallery shows for it.
//
// Loaded in <head>, before sketch.js, so the bar is in place before p5 runs
// setup() and measures #canvas-container.
//
//   ?cover=auto   wait for the sheet to stop changing, send it to the server as
//                 the gallery cover and set the title to "cover:done" — how
//                 tools/thumbs.js makes the covers of every sketch in one go

(function () {
  'use strict';

  const MARK = '<svg class="pp-mark" width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#f6f3ec"/><g fill="none" stroke="#1c1b18" stroke-width="1.8" stroke-linecap="round"><path d="M6 21c4-7 8-7 10 0s6 7 10 0"/><path d="M6 16c4-7 8-7 10 0s6 7 10 0" opacity=".5"/><path d="M6 11c4-7 8-7 10 0s6 7 10 0" opacity=".25"/></g><circle cx="16" cy="26" r="2" fill="#c8321f"/></svg>';
  const ICON = {
    left: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    doc: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5.5L12.5 4.5V14.5H4z M9 1.5V5h3.5 M6 8h4.5 M6 10.5h4.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h2.5l1.2-1.8h4.6L11.5 5H14v8H2z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="8" cy="8.8" r="2.3" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
  };

  function slugify(s) {
    return s.replace(/\.html$/i, '').toLowerCase()
      .normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  const first = decodeURIComponent(location.pathname.split('/')[1] || '');
  const slug = slugify(first);
  const params = new URLSearchParams(location.search);
  const auto = params.get('cover') === 'auto';

  // fonts — the fallbacks in base.css stand in when offline
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap';
  document.head.appendChild(font);

  if (!document.querySelector('link[rel="icon"]')) {
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.href = '/site/favicon.svg';
    document.head.appendChild(icon);
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  let coverBtn = null;

  function build() {
    const app = document.getElementById('app');
    const own = !app && !document.querySelector('script[src="sketch.js"]');

    if (own) {
      // a single-file page with a layout and a style of its own: leave both alone,
      // a pill in the corner, wearing only base.css
      if (!document.querySelector('link[href="/site/base.css"], link[href="/site/theme.css"]')) {
        const base = document.createElement('link');
        base.rel = 'stylesheet';
        base.href = '/site/base.css';
        document.head.appendChild(base);
      }
      const pill = document.createElement('a');
      pill.id = 'pp-pill';
      pill.href = '/';
      pill.innerHTML = MARK + '<span>All generators</span>';
      document.body.appendChild(pill);
      return;
    }

    if (app) document.documentElement.classList.add('pp-app');
    const bar = document.createElement('header');
    bar.id = 'pp-bar';
    bar.innerHTML =
      '<a class="pp-home" href="/" title="All generators">' + MARK + '<span>Generators</span></a>' +
      '<span class="pp-sep"></span>' +
      '<span class="pp-num"></span>' +
      '<span class="pp-title">' + esc(document.title) + '</span>' +
      '<span class="pp-spacer"></span>' +
      '<a class="pp-btn pp-readme" hidden target="_blank" rel="noopener">' + ICON.doc + '<span class="pp-label">README</span></a>' +
      '<button class="pp-btn pp-cover" type="button" title="Use the sheet as it is now as this generator\'s picture in the gallery">' + ICON.cam + '<span class="pp-label">Use as cover</span></button>' +
      '<span class="pp-nav">' +
      '<a class="pp-btn pp-prev" aria-disabled="true" title="Previous generator">' + ICON.left + '</a>' +
      '<a class="pp-btn pp-next" aria-disabled="true" title="Next generator">' + ICON.right + '</a>' +
      '</span>';
    document.body.insertBefore(bar, document.body.firstChild);

    coverBtn = bar.querySelector('.pp-cover');
    coverBtn.addEventListener('click', () => sendCover(false));

    fetch('/api/generators').then(r => r.json()).then(list => {
      const byNum = list.slice().sort((a, b) => (a.num ?? 1e9) - (b.num ?? 1e9));
      const i = byNum.findIndex(g => g.slug === slug || (g.num !== null && slug.startsWith('p5js' + g.num + '-')) || slug === 'p5js' + g.num);
      if (i < 0) return;
      const g = byNum[i];
      if (g.num !== null) bar.querySelector('.pp-num').textContent = 'No. ' + g.num;
      bar.querySelector('.pp-title').textContent = g.title;
      if (g.readme) {
        const r = bar.querySelector('.pp-readme');
        r.href = g.readme;
        r.hidden = false;
      }
      const link = (el, h) => {
        if (!h) return;
        el.href = h.href;
        el.title = (h.num !== null ? 'No. ' + h.num + ' — ' : '') + h.title;
        el.removeAttribute('aria-disabled');
      };
      link(bar.querySelector('.pp-prev'), byNum[i - 1]);
      link(bar.querySelector('.pp-next'), byNum[i + 1]);
    }).catch(() => {});
  }

  // ---------------------------------------------------------------------------
  // The cover: the sheet as it stands, at most 1100 px on its long side, WebP
  // ---------------------------------------------------------------------------

  function sheetCanvas() {
    const all = Array.from(document.querySelectorAll('canvas'))
      .filter(c => !c.classList.contains('overlay') && c.width > 8 && c.height > 8 && c.offsetParent !== null);
    if (!all.length) return null;
    const p5c = all.filter(c => c.classList.contains('p5Canvas'));
    const pool = p5c.length ? p5c : all;
    return pool.reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a));
  }

  function sheetSvg() {
    const all = Array.from(document.querySelectorAll('svg'))
      .filter(s => !s.closest('#pp-bar, #pp-pill'))
      .map(s => ({ s, r: s.getBoundingClientRect() }))
      .filter(o => o.r.width > 60 && o.r.height > 60);
    if (!all.length) return null;
    return all.reduce((a, b) => (b.r.width * b.r.height > a.r.width * a.r.height ? b : a));
  }

  // the paper, and the strokes p5js21, p5js27 and p5js28 draw in WebGL on a canvas
  // laid over it; the guides overlay is never part of the sheet
  function stacked(c) {
    const r = c.getBoundingClientRect();
    if (!c.parentElement || r.width < 1) return { img: c, w: c.width, h: c.height };
    const layers = Array.from(c.parentElement.querySelectorAll('canvas.strokes')).filter(l => l.width > 0);
    if (!layers.length) return { img: c, w: c.width, h: c.height };
    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(c, 0, 0);
    const k = c.width / r.width;
    for (const l of layers) {
      const lr = l.getBoundingClientRect();
      ctx.drawImage(l, (lr.left - r.left) * k, (lr.top - r.top) * k, lr.width * k, lr.height * k);
    }
    return { img: out, w: out.width, h: out.height };
  }

  async function source() {
    const c = sheetCanvas();
    if (c) return stacked(c);
    const o = sheetSvg();
    if (!o) return null;
    const clone = o.s.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', Math.round(o.r.width));
    clone.setAttribute('height', Math.round(o.r.height));
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const scale = 2;
    return { img, w: Math.round(o.r.width * scale), h: Math.round(o.r.height * scale), done: () => URL.revokeObjectURL(url) };
  }

  async function render(max) {
    const s = await source();
    if (!s) return null;
    const k = Math.min(1, max / Math.max(s.w, s.h));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(s.w * k));
    out.height = Math.max(1, Math.round(s.h * k));
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(s.img, 0, 0, out.width, out.height);
    if (s.done) s.done();
    return out;
  }

  async function fingerprint() {
    const c = await render(64);
    if (!c) return null;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i += 4) h = Math.imul(h ^ (d[i] + 3 * d[i + 1] + 7 * d[i + 2]), 16777619);
    return c.width + 'x' + c.height + ':' + (h >>> 0);
  }

  function flash(text, cls) {
    if (!coverBtn) return;
    const label = coverBtn.querySelector('.pp-label');
    const was = label.textContent;
    label.textContent = text;
    if (cls) coverBtn.classList.add(cls);
    setTimeout(() => { label.textContent = was; coverBtn.classList.remove('pp-done'); }, 1800);
  }

  async function sendCover(quiet) {
    try {
      const c = await render(1100);
      if (!c) throw new Error('no canvas on the page');
      const blob = await new Promise(res => c.toBlob(res, 'image/webp', 0.84));
      if (!blob || blob.type !== 'image/webp') throw new Error('this browser cannot write WebP');
      const r = await fetch('/api/thumb/' + slug, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/webp' } });
      if (!r.ok) throw new Error(await r.text());
      if (!quiet) flash('Saved as cover', 'pp-done');
      return true;
    } catch (e) {
      console.warn('cover:', e.message);
      if (!quiet) flash('Failed: ' + e.message);
      return false;
    }
  }

  // wait until the sheet has looked the same for a while, then send it
  async function autoCover() {
    const start = Date.now();
    let last = null, same = 0;
    for (;;) {
      await new Promise(r => setTimeout(r, 700));
      const fp = await fingerprint().catch(() => null);
      if (fp && fp === last) same++; else same = 0;
      last = fp;
      const t = Date.now() - start;
      if ((fp && same >= 4 && t > 3000) || t > 60000) break;
    }
    const ok = await sendCover(true);
    document.title = ok ? 'cover:done' : 'cover:failed';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
  if (auto) window.addEventListener('load', autoCover);
})();
