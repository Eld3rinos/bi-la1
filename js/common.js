'use strict';
/* Shared layout: header, sidebar, pager, theme, quizzes, math rendering, progress. */

const CHAPTERS = [
  { slug: '01-systems',       title: 'Soustavy lineárních rovnic',  en: 'Systems of linear equations', blurb: 'Gaussova eliminace, odstupňovaný tvar, parametrický zápis řešení.' },
  { slug: '02-matrices',      title: 'Matice a operace s nimi',     en: 'Matrices', blurb: 'Součin matic, transpozice, jednotková matice, elementární matice.' },
  { slug: '03-fields',        title: 'Tělesa',                      en: 'Fields', blurb: 'Axiomy tělesa, ℤₚ, inverze pomocí rozšířeného Eukleidova algoritmu.' },
  { slug: '04-vector-spaces', title: 'Vektorové prostory',          en: 'Vector spaces', blurb: 'Axiomy, podprostory, lineární kombinace a lineární obal.' },
  { slug: '05-independence',  title: 'Lineární nezávislost, báze',  en: 'Linear independence, basis', blurb: 'Nezávislost, báze, dimenze, souřadnice, Steinitzova věta.' },
  { slug: '06-rank',          title: 'Hodnost a Frobeniova věta',   en: 'Rank, Frobenius theorem', blurb: 'Řádkový a sloupcový prostor, hodnost, struktura množiny řešení.' },
  { slug: '07-inverse',       title: 'Regulární matice a inverze',  en: 'Regular matrices, inverse', blurb: 'Ekvivalentní podmínky regularity, výpočet A⁻¹.' },
  { slug: '08-determinants',  title: 'Determinanty',                en: 'Determinants', blurb: 'Permutace, vlastnosti, výpočet, Laplaceův rozvoj, Cramerovo pravidlo.' },
  { slug: '09-linear-maps',   title: 'Lineární zobrazení',          en: 'Linear maps', blurb: 'Jádro, obraz, matice zobrazení, matice přechodu.' },
  { slug: '10-eigen',         title: 'Vlastní čísla a vektory',     en: 'Eigenvalues and eigenvectors', blurb: 'Charakteristický polynom, vlastní podprostory, diagonalizace.' },
];

const LA1 = (() => {
  const body = document.body;
  const root = body.dataset.root || '';
  const current = body.dataset.chapter || null;
  const page = body.dataset.page || null;

  /* ---------- Progress ---------- */
  const KEY = 'la1-done';
  const getDone = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); } };
  const setDone = (s) => localStorage.setItem(KEY, JSON.stringify([...s]));

  /* ---------- Theme ---------- */
  const THEME_KEY = 'la1-theme';
  const preferred = localStorage.getItem(THEME_KEY) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = preferred;

  function chapterUrl(slug) { return `${root}chapters/${slug}.html`; }

  /* ---------- Header ---------- */
  function buildHeader() {
    const h = document.createElement('header');
    h.className = 'site-header';
    h.innerHTML = `
      <button class="icon-btn" id="menu-btn" aria-label="Menu">☰</button>
      <a class="brand" href="${root}index.html"><span class="logo">LA1</span><span>Lineární algebra 1</span></a>
      <nav>
        <a href="${root}index.html" class="${page === 'home' ? 'active' : ''} hide-sm">Kapitoly</a>
        <a href="${root}tools.html" class="${page === 'tools' ? 'active' : ''}">Nástroje</a>
        <a href="${root}cheatsheet.html" class="${page === 'cheatsheet' ? 'active' : ''}">Tahák</a>
        <button class="icon-btn" id="theme-btn" aria-label="Přepnout tmavý režim" title="Přepnout tmavý režim">${preferred === 'dark' ? '☀' : '☾'}</button>
      </nav>`;
    body.prepend(h);
    h.querySelector('#theme-btn').addEventListener('click', (e) => {
      const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = t;
      localStorage.setItem(THEME_KEY, t);
      e.currentTarget.textContent = t === 'dark' ? '☀' : '☾';
      document.dispatchEvent(new CustomEvent('themechange'));
    });
    h.querySelector('#menu-btn').addEventListener('click', () => body.classList.toggle('menu-open'));
  }

  /* ---------- Sidebar + layout ---------- */
  function buildLayout() {
    const main = document.querySelector('main.content');
    if (!main) return;
    const layout = document.createElement('div');
    layout.className = 'layout';
    main.replaceWith(layout);
    if (current) {
      const aside = document.createElement('aside');
      aside.className = 'sidebar';
      const done = getDone();
      const items = CHAPTERS.map((c, i) => `
        <li><a href="${chapterUrl(c.slug)}" class="${c.slug === current ? 'active' : ''}">
          <span class="num">${i + 1}</span><span>${c.title}</span>${done.has(c.slug) ? '<span class="done">✓</span>' : ''}
        </a></li>`).join('');
      const toc = [...main.querySelectorAll('h2[id]')].map(h => `<a href="#${h.id}">${h.textContent}</a>`).join('');
      aside.innerHTML = `<h4>Kapitoly</h4><ol>${items}</ol>${toc ? `<h4>Na této stránce</h4><div class="toc">${toc}</div>` : ''}`;
      layout.appendChild(aside);
      aside.addEventListener('click', (e) => { if (e.target.closest('a')) body.classList.remove('menu-open'); });
    } else {
      layout.classList.add('no-sidebar');
    }
    layout.appendChild(main);
    if (current) buildPager(main);

    const f = document.createElement('footer');
    f.className = 'site-footer';
    f.innerHTML = `Neoficiální studijní materiál k předmětu BI-LA1 (Lineární algebra 1) na FIT ČVUT. Není spojen s fakultou ani jí schválen — vždy se řiďte oficiálními přednáškami.`;
    body.appendChild(f);
  }

  function buildPager(main) {
    const idx = CHAPTERS.findIndex(c => c.slug === current);
    const done = getDone();
    const md = document.createElement('div');
    md.className = 'mark-done';
    const btn = document.createElement('button');
    btn.className = 'btn ' + (done.has(current) ? 'secondary' : '');
    const label = () => { btn.textContent = getDone().has(current) ? '✓ Označeno jako hotové' : 'Označit kapitolu jako hotovou'; btn.className = 'btn ' + (getDone().has(current) ? 'secondary' : ''); };
    label();
    btn.addEventListener('click', () => {
      const s = getDone();
      s.has(current) ? s.delete(current) : s.add(current);
      setDone(s); label();
      const link = document.querySelector(`.sidebar a[href$="${current}.html"]`);
      if (link) {
        const d = link.querySelector('.done');
        if (s.has(current) && !d) link.insertAdjacentHTML('beforeend', '<span class="done">✓</span>');
        if (!s.has(current) && d) d.remove();
      }
    });
    md.appendChild(btn);
    main.appendChild(md);

    const pager = document.createElement('nav');
    pager.className = 'pager';
    const prev = CHAPTERS[idx - 1], next = CHAPTERS[idx + 1];
    pager.innerHTML =
      (prev ? `<a class="prev" href="${chapterUrl(prev.slug)}"><small>← Předchozí</small>${idx}. ${prev.title}</a>` : '') +
      (next ? `<a class="next" href="${chapterUrl(next.slug)}"><small>Další →</small>${idx + 2}. ${next.title}</a>` : `<a class="next" href="${root}cheatsheet.html"><small>Hotovo? →</small>Tahák</a>`);
    main.appendChild(pager);
  }

  /* ---------- Chapter heading ---------- */
  function buildKicker() {
    if (!current) return;
    const idx = CHAPTERS.findIndex(c => c.slug === current);
    const h1 = document.querySelector('main h1');
    if (h1 && idx >= 0) {
      const k = document.createElement('div');
      k.className = 'chapter-kicker';
      k.textContent = `Kapitola ${idx + 1}`;
      h1.before(k);
      document.title = `${idx + 1}. ${CHAPTERS[idx].title} — LA1`;
    }
  }

  /* ---------- Quizzes ---------- */
  function initQuizzes() {
    document.querySelectorAll('.quiz').forEach(q => {
      const opts = q.querySelectorAll('ol.opts li');
      opts.forEach(li => li.addEventListener('click', () => {
        if (q.classList.contains('answered')) return;
        q.classList.add('answered');
        opts.forEach(o => { if (o.hasAttribute('data-ok')) o.classList.add('right'); });
        if (!li.hasAttribute('data-ok')) li.classList.add('wrong');
      }));
      if (!q.querySelector('.reset')) {
        const ex = q.querySelector('.explain');
        const r = document.createElement('a');
        r.href = '#'; r.className = 'reset'; r.textContent = ' Zkusit znovu';
        r.addEventListener('click', (e) => { e.preventDefault(); q.classList.remove('answered'); opts.forEach(o => o.classList.remove('right', 'wrong')); });
        if (ex) ex.appendChild(r);
      }
    });
  }

  /* ---------- Math ---------- */
  const katexOptions = {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false },
    ],
    throwOnError: false,
    macros: {
      '\\R': '\\mathbb{R}', '\\Q': '\\mathbb{Q}', '\\C': '\\mathbb{C}', '\\N': '\\mathbb{N}', '\\Z': '\\mathbb{Z}',
      '\\T': '\\mathbb{T}', '\\rank': '\\operatorname{rank}', '\\span': '\\operatorname{span}',
      '\\Ker': '\\operatorname{Ker}', '\\Im': '\\operatorname{Im}', '\\sgn': '\\operatorname{sgn}',
      '\\tr': '\\operatorname{tr}', '\\adj': '\\operatorname{adj}',
      '\\vek': '\\boldsymbol{#1}',
    },
  };
  function renderMath(el = document.body) {
    if (window.renderMathInElement) window.renderMathInElement(el, katexOptions);
  }
  function tex(str, display = false) {
    if (!window.katex) return str;
    return window.katex.renderToString(str, { throwOnError: false, displayMode: display, macros: katexOptions.macros });
  }

  /* ---------- Home cards ---------- */
  function buildCards() {
    const wrap = document.getElementById('chapter-cards');
    if (!wrap) return;
    const done = getDone();
    wrap.innerHTML = CHAPTERS.map((c, i) => `
      <a class="card" href="${chapterUrl(c.slug)}">
        ${done.has(c.slug) ? '<span class="badge">✓ hotovo</span>' : ''}
        <span class="n">Kapitola ${i + 1}</span>
        <h3>${c.title}</h3>
        <p class="cz">${c.en}</p>
        <p>${c.blurb}</p>
      </a>`).join('');
    const bar = document.getElementById('progress-bar');
    const txt = document.getElementById('progress-text');
    const n = CHAPTERS.filter(c => done.has(c.slug)).length;
    if (bar) bar.style.width = `${(100 * n) / CHAPTERS.length}%`;
    if (txt) txt.textContent = `${n} / ${CHAPTERS.length} kapitol označeno jako hotové`;
  }

  buildHeader();
  buildKicker();
  buildLayout();
  buildCards();
  initQuizzes();
  renderMath();

  return { renderMath, tex, CHAPTERS };
})();
