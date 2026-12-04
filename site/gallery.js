(function () {
  'use strict';

  const grid = document.getElementById('grid');
  const tpl = document.getElementById('card');
  const q = document.getElementById('q');
  const empty = document.getElementById('empty');
  const count = document.getElementById('count');

  let all = [];
  let sort = 'new';
  try { sort = localStorage.getItem('pp-sort') || 'new'; } catch (e) { /* private window */ }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function hl(text, words) {
    let h = esc(text);
    for (const w of words) {
      if (!w) continue;
      const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      h = h.replace(re, '<mark>$1</mark>');
    }
    return h;
  }

  function fmtDate(d) {
    if (!d) return '';
    const t = new Date(d + 'T12:00:00');
    return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // a sheet lies on the table a hair askew, the same way every time
  function tilt(slug) {
    let h = 0;
    for (const c of slug) h = (h * 31 + c.charCodeAt(0)) | 0;
    return ((((h >>> 0) % 1000) / 1000) - 0.5) * 2.2;
  }

  function card(g, words) {
    const el = tpl.content.firstElementChild.cloneNode(true);
    el.href = g.href;
    el.querySelector('.num').textContent = g.num !== null ? 'No. ' + g.num : 'single page';
    el.querySelector('.date').textContent = fmtDate(g.date);
    el.querySelector('.title').innerHTML = hl(g.title, words);
    const about = el.querySelector('.about');
    if (g.about) about.innerHTML = hl(g.about, words); else about.remove();
    const img = el.querySelector('img');
    img.style.setProperty('--tilt', tilt(g.slug).toFixed(2) + 'deg');
    if (g.thumb) {
      img.src = g.thumb;
      img.alt = g.title;
      img.onerror = () => el.classList.add('bare');
    } else {
      el.classList.add('bare');
    }
    const readme = el.querySelector('.readme');
    if (g.readme) {
      readme.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        window.open(g.readme, '_blank', 'noopener');
      });
    } else readme.remove();
    return el;
  }

  function render() {
    const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = all
      .filter(g => {
        const hay = (g.title + ' ' + g.about + ' ' + g.slug + ' ' + (g.num ?? '')).toLowerCase();
        return words.every(w => hay.includes(w));
      })
      .sort((a, b) => {
        const d = (a.num ?? -1) - (b.num ?? -1);
        return sort === 'old' ? d : -d;
      });
    grid.replaceChildren(...list.map(g => card(g, words)));
    empty.hidden = list.length > 0;
    const covered = all.filter(g => g.thumb).length;
    count.textContent = words.length
      ? `${list.length} of ${all.length} generators`
      : `${all.length} generators · ${covered} with a cover`;
  }

  document.querySelectorAll('.seg button').forEach(b => {
    b.classList.toggle('on', b.dataset.sort === sort);
    b.addEventListener('click', () => {
      sort = b.dataset.sort;
      try { localStorage.setItem('pp-sort', sort); } catch (e) { /* private window */ }
      document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
      render();
    });
  });

  q.addEventListener('input', render);
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== q) {
      e.preventDefault();
      q.focus();
      q.select();
    } else if (e.key === 'Escape' && document.activeElement === q) {
      q.value = '';
      render();
      q.blur();
    }
  });

  fetch('/api/generators')
    .then(r => r.json())
    .then(list => { all = list; render(); })
    .catch(() => { count.textContent = 'The list did not load — is the server running?'; });
})();
