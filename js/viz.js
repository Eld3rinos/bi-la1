'use strict';
/* Vizualizace lineárního zobrazení R² → R² zadaného maticí 2×2.
   Použití: <div class="viz-map"></div> (volitelně data-a, data-b, data-c, data-d). */

(() => {
  const SIZE = 400, S = 36, C = SIZE / 2; // px na jednotku, střed
  const P = (x, y) => [C + S * x, C - S * y];
  const fmt = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(3).replace(/0+$/, '').replace(/\.$/, ''));

  const PRESETS = [
    { name: 'Identita', m: [1, 0, 0, 1] },
    { name: 'Rotace o 90°', m: [0, -1, 1, 0] },
    { name: 'Rotace o 30°', m: [0.866, -0.5, 0.5, 0.866] },
    { name: 'Zkosení', m: [1, 1, 0, 1] },
    { name: 'Škálování', m: [2, 0, 0, 0.5] },
    { name: 'Osová souměrnost', m: [1, 0, 0, -1] },
    { name: 'Projekce na osu x', m: [1, 0, 0, 0] },
    { name: 'Singulární', m: [1, 2, 0.5, 1] },
    { name: 'Vlastní vektory', m: [2, 1, 1, 2] },
  ];

  function arrowPath(x1, y1, x2, y2) {
    const [a, b] = P(x1, y1), [c, d] = P(x2, y2);
    const len = Math.hypot(c - a, d - b);
    if (len < 1) return '';
    const ux = (c - a) / len, uy = (d - b) / len, h = 10, w = 5;
    const bx = c - ux * h, by = d - uy * h;
    return `M${a},${b}L${bx},${by}M${c},${d}L${bx - uy * w},${by + ux * w}L${bx + uy * w},${by - ux * w}Z`;
  }

  function init(root) {
    const m0 = ['a', 'b', 'c', 'd'].map((k, i) => parseFloat(root.dataset[k] ?? [2, 1, 1, 2][i]));
    root.classList.add('viz');
    root.innerHTML = `
      <svg viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="Vizualizace lineárního zobrazení">
        <style>
          .g0{stroke:var(--border);stroke-width:1}
          .ax{stroke:var(--muted);stroke-width:1.2}
          .g1{stroke:var(--accent);stroke-opacity:.35;stroke-width:1}
          .sq{fill:var(--accent);fill-opacity:.16;stroke:var(--accent);stroke-width:1.5}
          .e1{stroke:#e8590c;fill:#e8590c;stroke-width:2.5}
          .e2{stroke:#1c7ed6;fill:#1c7ed6;stroke-width:2.5}
          .v{stroke:var(--muted);fill:var(--muted);stroke-width:2}
          .av{stroke:#2b8a3e;fill:#2b8a3e;stroke-width:2.5}
          .eig{stroke:var(--thm);stroke-width:1.5;stroke-dasharray:6 5}
          .handle{fill:var(--muted);fill-opacity:.25;cursor:grab}
        </style>
        <g class="static"></g><g class="dyn"></g>
      </svg>
      <div>
        <div class="presets"></div>
        <div>Matice ${'<span class="mt"></span>'}</div>
        <div class="mat-in">
          <input type="number" step="0.1" data-i="0"><input type="number" step="0.1" data-i="1">
          <input type="number" step="0.1" data-i="2"><input type="number" step="0.1" data-i="3">
        </div>
        <div class="info"></div>
        <p class="hint"><span class="legend-dot" style="background:#e8590c"></span>${'A·e₁'} = 1. sloupec &nbsp; <span class="legend-dot" style="background:#1c7ed6"></span>A·e₂ = 2. sloupec &nbsp; <span class="legend-dot" style="background:#2b8a3e"></span>A·v (šedý vektor v táhněte myší)</p>
      </div>`;
    const svg = root.querySelector('svg'), dyn = root.querySelector('.dyn'), stat = root.querySelector('.static');
    const inputs = [...root.querySelectorAll('.mat-in input')];
    const info = root.querySelector('.info');
    let M = m0.slice(), v = [1, 2];
    inputs.forEach((inp, i) => { inp.value = M[i]; });

    let s = '';
    for (let k = -6; k <= 6; k++) {
      const [x1, y1] = P(k, -6), [x2, y2] = P(k, 6), [x3, y3] = P(-6, k), [x4, y4] = P(6, k);
      s += `<line class="${k === 0 ? 'ax' : 'g0'}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="${k === 0 ? 'ax' : 'g0'}" x1="${x3}" y1="${y3}" x2="${x4}" y2="${y4}"/>`;
    }
    stat.innerHTML = s;

    const pr = root.querySelector('.presets');
    pr.innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}">${p.name}</button>`).join('');
    pr.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      M = PRESETS[+b.dataset.i].m.slice(); inputs.forEach((inp, i) => { inp.value = M[i]; }); draw();
    });
    inputs.forEach((inp) => inp.addEventListener('input', () => { const x = parseFloat(inp.value); if (!isNaN(x)) { M[+inp.dataset.i] = x; draw(); } }));

    const apply = (x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];

    function draw() {
      const [a, b, c, d] = M;
      let h = '';
      for (let k = -8; k <= 8; k++) {
        const p1 = P(...apply(k, -8)), p2 = P(...apply(k, 8)), p3 = P(...apply(-8, k)), p4 = P(...apply(8, k));
        h += `<line class="g1" x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}"/><line class="g1" x1="${p3[0]}" y1="${p3[1]}" x2="${p4[0]}" y2="${p4[1]}"/>`;
      }
      const sq = [[0, 0], [a, c], [a + b, c + d], [b, d]].map((q) => P(...q).join(',')).join(' ');
      h += `<polygon class="sq" points="${sq}"/>`;
      // vlastní vektory (reálné)
      const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
      let eigTxt = '';
      if (disc >= -1e-12) {
        const r = Math.sqrt(Math.max(disc, 0));
        const ls = r < 1e-9 ? [tr / 2] : [(tr + r) / 2, (tr - r) / 2];
        const parts = [];
        ls.forEach((l) => {
          let vecs = [];
          if (Math.abs(b) > 1e-9) vecs = [[b, l - a]];
          else if (Math.abs(c) > 1e-9) vecs = [[l - d, c]];
          else vecs = (Math.abs(a - l) < 1e-9 && Math.abs(d - l) < 1e-9) ? [[1, 0], [0, 1]] : Math.abs(a - l) < 1e-9 ? [[1, 0]] : [[0, 1]];
          vecs.forEach(([x, y]) => {
            const n = Math.hypot(x, y); const p1 = P(-12 * x / n, -12 * y / n), p2 = P(12 * x / n, 12 * y / n);
            h += `<line class="eig" x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}"/>`;
          });
          parts.push(`λ = ${fmt(l)}${vecs.length === 2 ? ' (celá rovina)' : `, směr (${fmt(vecs[0][0])}, ${fmt(vecs[0][1])})`}`);
        });
        eigTxt = `Reálná vlastní čísla: ${parts.join('; ')} — fialové čárkované přímky se zobrazí samy na sebe.`;
      } else {
        eigTxt = 'Žádná reálná vlastní čísla (komplexní) — žádný směr se nezachovává.';
      }
      h += `<path class="e1" d="${arrowPath(0, 0, a, c)}"/><path class="e2" d="${arrowPath(0, 0, b, d)}"/>`;
      const av = apply(...v);
      h += `<path class="v" d="${arrowPath(0, 0, ...v)}"/><path class="av" d="${arrowPath(0, 0, ...av)}"/>`;
      const hp = P(...v);
      h += `<circle class="handle" cx="${hp[0]}" cy="${hp[1]}" r="12"/>`;
      dyn.innerHTML = h;
      root.querySelector('.mt').innerHTML = LA1.tex(`A = \\begin{pmatrix} ${fmt(a)} & ${fmt(b)} \\\\ ${fmt(c)} & ${fmt(d)} \\end{pmatrix}`);
      const area = Math.abs(det) < 1e-12 ? 'Obraz je přímka nebo bod — zobrazení není prosté (singulární matice).' : det < 0 ? `Plochy se násobí ${fmt(Math.abs(det))}× a orientace se obrací (det &lt; 0).` : `Plochy se násobí ${fmt(det)}×, orientace zachována.`;
      info.innerHTML = `<p><strong>det A = ${fmt(det)}</strong>. ${area}</p><p>v = (${fmt(v[0])}, ${fmt(v[1])}), &nbsp; A·v = (${fmt(av[0])}, ${fmt(av[1])})</p><p>${eigTxt}</p>`;
    }

    let drag = false;
    const toWorld = (e) => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * SIZE, y = ((e.clientY - r.top) / r.height) * SIZE;
      return [Math.round(((x - C) / S) * 4) / 4, Math.round(((C - y) / S) * 4) / 4];
    };
    svg.addEventListener('pointerdown', (e) => { drag = true; svg.setPointerCapture(e.pointerId); v = toWorld(e); draw(); });
    svg.addEventListener('pointermove', (e) => { if (drag) { v = toWorld(e); draw(); } });
    svg.addEventListener('pointerup', () => { drag = false; });
    draw();
  }

  document.querySelectorAll('.viz-map').forEach(init);
})();
