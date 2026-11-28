(function(){
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* ---------- theme (light / dark) ---------- */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('guide-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
  root.setAttribute('data-theme', initialTheme);

  function syncThemeButton() {
    const btn = $('#themeToggle');
    if (!btn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    btn.innerHTML = isDark ? '&#9788; Light' : '&#9790; Dark';
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  syncThemeButton();

  const toggleBtn = $('#themeToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('guide-theme', next);
      syncThemeButton();
    });
  }

  /* ---------- copy button on every pre.code (skip .chain / .nocopy) ---------- */
  $$('pre.code').forEach(pre => {
    const wrap = document.createElement('div');
    wrap.className = 'code-wrap' + (pre.classList.contains('z') ? ' z' : '') + (pre.classList.contains('rv') ? ' rv' : '');
    pre.classList.remove('z', 'rv');
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    if (pre.closest('.chain') || pre.classList.contains('nocopy')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('copied');
        }, 1600);
      } catch (_) {}
    });
    wrap.appendChild(btn);
  });

  /* ---------- back to top pill ---------- */
  const btt = document.createElement('button');
  btt.type = 'button';
  btt.className = 'btt';
  btt.innerHTML = '&uarr; Top';
  btt.setAttribute('aria-label', 'Back to top');
  btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(btt);

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -32px 0px' });

  $$('.rv').forEach(el => {
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains('rv')) : [];
    const i = sib.indexOf(el);
    if (i > 0) el.style.transitionDelay = Math.min(i * 55, 320) + 'ms';
    io.observe(el);
  });

  document.addEventListener('transitionend', e => {
    if (e.target.classList && e.target.classList.contains('in')) {
      e.target.style.transitionDelay = '';
    }
  });

  addEventListener('hashchange', () => {
    const t = document.getElementById(location.hash.slice(1));
    if (t) {
      t.querySelectorAll('.rv').forEach(x => x.classList.add('in'));
      if (t.classList.contains('rv')) t.classList.add('in');
    }
  });

  /* ---------- hover zoom origin (always active by default) ---------- */
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('.z');
    if (!el) return;
    const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    el.style.setProperty('--ox', r.left < 120 ? '0%' : (r.right > vw - 120 ? '100%' : '50%'));
    el.style.setProperty('--oy', r.top < 120 ? '0%' : (r.bottom > vh - 60 ? '100%' : '50%'));
  });

  /* ---------- side navigation ---------- */
  const side = $('#side');
  if (!side) return;

  const currentFile = location.pathname.split('/').pop() || 'index.html';
  const allLinks = $$('#side a[data-sec]');

  allLinks.forEach(a => {
    const href = a.getAttribute('href') || '';
    const [filePart, hashPart] = href.split('#');
    const isSamePage = !filePart || filePart === currentFile;
    if (!isSamePage || !hashPart) return;
    const sec = document.getElementById(hashPart);
    if (!sec || !a.closest('.gl')) return;
    const items = [...sec.querySelectorAll('[data-toc]')];
    if (!items.length) return;
    const d = document.createElement('div');
    d.className = 'subl';
    items.forEach((h, j) => {
      if (!h.id) h.id = sec.id + '-' + (j + 1);
      const l = document.createElement('a');
      l.href = '#' + h.id;
      l.textContent = h.dataset.toc;
      d.appendChild(l);
    });
    a.after(d);
  });

  $$('#side .grp').forEach(g => {
    const hasMatch = [...g.querySelectorAll('.gl a')].some(a => {
      const f = (a.getAttribute('href') || '').split('#')[0];
      return f === currentFile;
    });
    if (hasMatch) {
      g.classList.add('open', 'active-page');
    }
  });

  $$('#side .navlink').forEach(a => {
    const f = (a.getAttribute('href') || '').split('#')[0];
    if (f === currentFile) a.classList.add('cur');
  });

  const closedByUser = new Set();
  $$('#side .gh').forEach(b => b.addEventListener('click', () => {
    const g = b.parentElement;
    g.classList.toggle('open');
    if (g.classList.contains('open')) closedByUser.delete(g);
    else closedByUser.add(g);
  }));

  const navOpen = $('#navOpen'), navClose = $('#navClose'), navOutline = $('#navOutline');
  if (navOpen) navOpen.onclick = () => { $$('#side .grp').forEach(g => g.classList.add('open')); closedByUser.clear(); };
  if (navClose) navClose.onclick = () => { $$('#side .grp').forEach(g => { g.classList.remove('open'); closedByUser.add(g); }); };
  if (navOutline) navOutline.onclick = e => {
    const on = document.body.classList.toggle('outline');
    e.currentTarget.classList.toggle('on', on);
    if (on) { $$('#side .grp').forEach(g => g.classList.add('open')); closedByUser.clear(); }
  };

  const pageLinks = allLinks.filter(a => {
    const [f, h] = (a.getAttribute('href') || '').split('#');
    return (!f || f === currentFile) && h && document.getElementById(h);
  });
  const secs = pageLinks.map(a => document.getElementById(a.getAttribute('href').split('#')[1]));

  function onScroll() {
    const H = document.documentElement.scrollHeight - innerHeight;
    const bar = $('#bar');
    if (bar) bar.style.width = (H > 0 ? (scrollY / H) * 100 : 0) + '%';
    btt.classList.toggle('show', scrollY > 420);
    if (!secs.length) return;
    let cur = 0;
    secs.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top < 150) cur = i;
    });
    pageLinks.forEach((a, i) => {
      a.classList.toggle('cur', i === cur);
      a.classList.toggle('seen', i < cur);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
