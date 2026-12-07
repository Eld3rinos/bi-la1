'use strict';
/* Maticová kalkulačka s výpisem kroků. Vyžaduje matrix.js a common.js. */

(() => {
  const el = (id) => document.getElementById(id);
  const calc = el('calc');
  if (!calc) return;

  const fieldSel = el('field'), pIn = el('prime'), opSel = el('op');
  const aIn = el('matA'), bIn = el('matB'), bWrap = el('matB-wrap'), out = el('output');
  const stepsChk = el('show-steps');

  const OPS = {
    solve:   { label: 'Řešit soustavu [A | b]', needsB: false, hint: 'Zadejte rozšířenou matici soustavy; znak | před posledním sloupcem je nepovinný.' },
    ref:     { label: 'Odstupňovaný tvar (GEM)', needsB: false, hint: 'Přímý chod Gaussovy eliminace.' },
    rref:    { label: 'Redukovaný odstupňovaný tvar', needsB: false, hint: 'Gaussova–Jordanova eliminace: pivoty rovny 1, nad i pod nimi nuly.' },
    rank:    { label: 'Hodnost', needsB: false, hint: '' },
    det:     { label: 'Determinant', needsB: false, hint: 'Počítá se převodem na horní trojúhelníkovou matici.' },
    inverse: { label: 'Inverzní matice', needsB: false, hint: 'Gaussova–Jordanova eliminace matice [A | I].' },
    kernel:  { label: 'Báze jádra (Ker A)', needsB: false, hint: 'Řeší homogenní soustavu Ax = o.' },
    product: { label: 'Součin A · B', needsB: true, hint: '' },
    eigen:   { label: 'Vlastní čísla a vektory', needsB: false, hint: 'Nad ℚ: jen racionální vlastní čísla. Nad ℤₚ: všechna vlastní čísla vyzkoušením každého λ.' },
  };
  opSel.innerHTML = Object.entries(OPS).map(([k, o]) => `<option value="${k}">${o.label}</option>`).join('');

  const PRESETS = [
    { name: 'Soustava 3×3', op: 'solve', A: '2 1 -1 | 8\n-3 -1 2 | -11\n-2 1 2 | -3' },
    { name: 'Nekonečně mnoho řešení', op: 'solve', A: '1 2 -1 3 | 1\n2 4 1 0 | 5\n3 6 0 3 | 6' },
    { name: 'Žádné řešení', op: 'solve', A: '1 1 1 | 1\n1 2 3 | 2\n2 3 4 | 4' },
    { name: 'Determinant 4×4', op: 'det', A: '1 2 0 3\n2 1 4 0\n0 3 1 2\n1 0 2 1' },
    { name: 'Inverze 3×3', op: 'inverse', A: '2 1 1\n1 3 2\n1 0 0' },
    { name: 'Diagonalizovatelná', op: 'eigen', A: '4 1\n2 3' },
    { name: 'Nediagonalizovatelná', op: 'eigen', A: '2 1 0\n0 2 0\n0 0 3' },
    { name: 'Soustava nad ℤ₅', op: 'solve', A: '1 2 3 | 1\n2 0 1 | 4\n3 1 1 | 0', field: 'zp', p: 5 },
  ];
  el('presets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}">${p.name}</button>`).join('');
  el('presets').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const p = PRESETS[+b.dataset.i];
    opSel.value = p.op; aIn.value = p.A;
    fieldSel.value = p.field || 'q'; if (p.p) pIn.value = p.p;
    sync(); run();
  });

  function sync() {
    bWrap.style.display = OPS[opSel.value].needsB ? '' : 'none';
    pIn.parentElement.style.display = fieldSel.value === 'zp' ? '' : 'none';
    el('op-hint').textContent = OPS[opSel.value].hint;
  }
  fieldSel.addEventListener('change', sync);
  opSel.addEventListener('change', sync);

  const T = (s, d = false) => LA1.tex(s, d);
  const D = (s) => `<div>${T(s, true)}</div>`;
  const plural = (k, one, few, many) => (k === 1 ? one : k >= 2 && k <= 4 ? few : many);

  function stepsHTML(start, steps, F, bar) {
    if (!stepsChk.checked) return '';
    let h = `<h3>Postup</h3><div class="step">${D(LA.texMatrix(start, F, bar))}</div>`;
    if (!steps.length) h += '<p class="muted">Není třeba žádných řádkových úprav.</p>';
    steps.forEach((s, i) => {
      h += `<div class="step"><div class="ops">Krok ${i + 1}: ${s.ops.map((o) => T(o)).join(', ')}</div>${D('\\sim ' + LA.texMatrix(s.M, F, bar))}</div>`;
    });
    return h;
  }

  function vectorCombo(particular, basis, F) {
    let s = '';
    if (particular) s += LA.texVector(particular, F);
    basis.forEach((v, i) => { s += `${s ? ' + ' : ''}t_{${i + 1}}${LA.texVector(v, F)}`; });
    return s || '\\mathbf{o}';
  }

  function run() {
    out.innerHTML = '';
    try {
      const F = fieldSel.value === 'q' ? LA.QF : LA.makeZp(parseInt(pIn.value, 10));
      const op = opSel.value;
      const { rows: A, bar } = LA.parseMatrix(aIn.value, F);
      const m = A.length, n = A[0].length;
      let h = '';
      const field = `nad ${T(F.texName)}`;

      if (op === 'solve') {
        const r = LA.solve(A, F);
        const nv = r.n;
        h += stepsHTML(A, r.steps, F, nv);
        h += `<div class="result">`;
        h += `<p>${T(`\\rank(A) = ${r.rankA},\\quad \\rank(A\\,|\\,\\mathbf{b}) = ${r.rankAb}`)} ${field}.</p>`;
        if (!r.consistent) {
          h += `<p><strong>Soustava nemá řešení.</strong> Hodnosti se liší (objevil se řádek ${T('(0\\ \\cdots\\ 0 \\mid c)')}, ${T('c \\neq 0')}), takže podle Frobeniovy věty je soustava neřešitelná.</p>`;
        } else if (!r.ker.basis.length) {
          h += `<p><strong>Soustava má právě jedno řešení:</strong></p>${D('\\mathbf{x} = ' + LA.texVector(r.particular, F))}`;
        } else {
          const free = r.ker.free.map((j) => `x_{${j + 1}}`).join(', ');
          h += `<p><strong>Soustava má nekonečně mnoho řešení</strong>${F.isQ ? '' : ` (nad ${T(F.texName)} jich je ${T(`${F.p}^{${r.ker.basis.length}}`)})`}. Volné proměnné: ${T(free)}. Parametrický zápis:</p>`;
          h += D(`\\mathbf{x} = ${vectorCombo(r.particular, r.ker.basis, F)},\\qquad t_i \\in ${F.texName}`);
          h += `<p class="hint">Partikulární řešení + lineární kombinace báze ${T('\\Ker A')} (dimenze ${T(`${nv} - ${r.rankA} = ${r.ker.basis.length}`)}).</p>`;
        }
        h += `</div>`;
      } else if (op === 'ref' || op === 'rref') {
        const r = LA.eliminate(A, F, { mode: op });
        h += stepsHTML(A, r.steps, F, bar);
        h += `<div class="result"><p>${op === 'ref' ? 'Odstupňovaný tvar' : 'Redukovaný odstupňovaný tvar'} ${field}:</p>${D(LA.texMatrix(r.A, F, bar))}<p>Sloupce s pivoty: ${r.pivots.map((c) => c + 1).join(', ') || 'žádné'} · hodnost ${r.rank}</p></div>`;
      } else if (op === 'rank') {
        const r = LA.eliminate(A, F, { mode: 'ref' });
        h += stepsHTML(A, r.steps, F, bar);
        h += `<div class="result">${D(`\\rank(A) = ${r.rank}`)}<p>Odstupňovaný tvar má ${r.rank} ${plural(r.rank, 'nenulový řádek', 'nenulové řádky', 'nenulových řádků')}.</p></div>`;
      } else if (op === 'det') {
        const r = LA.determinant(A, F);
        h += stepsHTML(A, r.steps, F, null);
        h += `<div class="result">`;
        if (r.rank < n) h += `<p>Odstupňovaný tvar má nulový řádek (hodnost ${r.rank} &lt; ${n}), proto</p>${D('\\det A = 0')}`;
        else {
          const prod = r.diag.map((x) => (F.isNeg(x) ? `(${F.toTeX(x)})` : F.toTeX(x))).join(' \\cdot ');
          h += `<p>Počet prohození řádků: ${r.swaps} (každé mění znaménko); přičtení násobku řádku determinant nemění. Determinant trojúhelníkové matice je součin prvků na diagonále.</p>`;
          h += D(`\\det A = ${r.swaps % 2 ? '-' : ''}${prod} = ${F.toTeX(r.det)}`);
        }
        h += `</div>`;
      } else if (op === 'inverse') {
        const r = LA.inverse(A, F);
        h += stepsHTML(r.aug, r.steps, F, n);
        h += `<div class="result">`;
        h += r.regular
          ? `<p>Vlevo vznikla jednotková matice ${T('I')}, takže vpravo je inverzní matice ${field}:</p>${D('A^{-1} = ' + LA.texMatrix(r.inv, F))}`
          : `<p><strong>Matice A je singulární</strong> (hodnost ${r.rank} &lt; ${n}), inverzní matice neexistuje.</p>`;
        h += `</div>`;
      } else if (op === 'kernel') {
        const r = LA.kernel(A, F);
        h += stepsHTML(A, r.steps, F, null);
        h += `<div class="result">`;
        if (!r.basis.length) h += `<p>${T('\\Ker A = \\{\\mathbf{o}\\}')} — homogenní soustava má jen triviální řešení (${T('\\dim\\Ker A = 0')}).</p>`;
        else {
          h += `<p>${T(`\\dim \\Ker A = ${n} - ${r.rank} = ${r.basis.length}`)}. Báze jádra:</p>`;
          h += D('\\Ker A = \\left\\langle ' + r.basis.map((v) => LA.texVector(v, F)).join(',\\ ') + '\\right\\rangle');
        }
        h += `</div>`;
      } else if (op === 'product') {
        const B = LA.parseMatrix(bIn.value, F).rows;
        const C = LA.multiply(A, B, F);
        h += `<div class="result"><p>${T(`(${m}\\times ${n})\\cdot(${B.length}\\times ${B[0].length}) \\to ${m}\\times ${B[0].length}`)}</p>${D(LA.texMatrix(A, F) + LA.texMatrix(B, F) + ' = ' + LA.texMatrix(C, F))}<p class="hint">Prvek na pozici ${T('(i,j)')} = ${T('i')}-tý řádek A krát ${T('j')}-tý sloupec B.</p></div>`;
      } else if (op === 'eigen') {
        if (m !== n) throw new Error('Vlastní čísla má jen čtvercová matice');
        h += eigenHTML(A, F, n);
      }
      out.innerHTML = h;
    } catch (e) {
      out.innerHTML = `<div class="error">${e.message}</div>`;
    }
  }

  function eigenHTML(A, F, n) {
    let h = '<div class="result">';
    let eig = [];
    let partial = false;
    if (F.isQ) {
      const c = LA.charPolyQ(A);
      const sign = n % 2 ? F.fromInt(-1) : F.one();
      const p = c.map((x) => F.mul(x, sign)); // det(A − λI) = (−1)^n det(λI − A)
      h += `<p>Charakteristický polynom:</p>${D(`p_A(\\lambda) = \\det(A - \\lambda I) = ${LA.polyTeX(p, F)}`)}`;
      const rr = LA.rationalRoots(c);
      eig = rr.roots;
      if (rr.rest.length > 1) {
        partial = true;
        h += `<p>Zbývající činitel bez racionálních kořenů: ${T(LA.polyTeX(rr.rest, F))} (stupeň ${rr.rest.length - 1}) — jeho kořeny jsou iracionální nebo komplexní a nejsou vypsány.</p>`;
      }
    } else {
      if (F.p > 2000) throw new Error('Pro vlastní čísla nad ℤₚ zvolte p ≤ 2000');
      for (let k = 0; k < F.p; k++) {
        const lam = F.fromInt(k);
        if (LA.rank(LA.subLambda(A, lam, F), F) < n) eig.push({ value: lam, mult: null });
      }
      h += `<p>Vyzkoušeli jsme všechna ${T(`\\lambda \\in ${F.texName}`)} a ponechali ta, pro která ${T('\\det(A-\\lambda I) = 0')}.</p>`;
    }
    if (!eig.length) h += `<p>Matice nemá v ${T(F.texName)} žádná vlastní čísla.</p>`;
    let diag = !partial;
    let geoSum = 0;
    eig.forEach((e) => {
      const k = LA.kernel(LA.subLambda(A, e.value, F), F);
      geoSum += k.basis.length;
      if (e.mult !== null && k.basis.length !== e.mult) diag = false;
      const lt = F.isNeg(e.value) ? '(' + F.toTeX(e.value) + ')' : F.toTeX(e.value);
      h += `<div class="step">${T(`\\lambda = ${F.toTeX(e.value)}`)}${e.mult !== null ? ` — algebraická násobnost ${e.mult}` : ''}, geometrická násobnost ${k.basis.length}${D(`\\Ker(A - ${lt} I) = \\left\\langle ${k.basis.map((v) => LA.texVector(v, F)).join(',\\ ')}\\right\\rangle`)}</div>`;
    });
    if (F.isQ) {
      h += diag && geoSum === n
        ? `<p><strong>Matice je diagonalizovatelná nad ${T('\\mathbb{Q}')}</strong>: vlastní vektory tvoří bázi, ${T('A = PDP^{-1}')}, kde sloupce ${T('P')} jsou vlastní vektory.</p>`
        : `<p><strong>Matice není diagonalizovatelná nad ${T('\\mathbb{Q}')}</strong>: ${partial ? 'ne všechna vlastní čísla jsou racionální.' : 'u některého vlastního čísla je geometrická násobnost menší než algebraická.'}</p>`;
    } else {
      h += geoSum === n
        ? `<p><strong>Matice je diagonalizovatelná nad ${T(F.texName)}</strong>: součet dimenzí vlastních podprostorů je ${n}.</p>`
        : `<p><strong>Matice není diagonalizovatelná nad ${T(F.texName)}</strong>: součet dimenzí vlastních podprostorů je jen ${geoSum} &lt; ${n}.</p>`;
    }
    return h + '</div>';
  }

  el('compute').addEventListener('click', run);
  calc.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); });

  // Parametry URL: ?op=solve&A=1 2|3;4 5|6&field=zp&p=5
  const qs = new URLSearchParams(location.search);
  if (qs.get('op') && OPS[qs.get('op')]) opSel.value = qs.get('op');
  if (qs.get('A')) aIn.value = qs.get('A').split(';').join('\n');
  if (qs.get('B')) bIn.value = qs.get('B').split(';').join('\n');
  if (qs.get('field') === 'zp') fieldSel.value = 'zp';
  if (qs.get('p')) pIn.value = qs.get('p');
  sync();
  if (qs.get('A')) { run(); calc.scrollIntoView(); }

  /* ---------- Tabulky Z_n ---------- */
  const zpBtn = el('zp-go');
  if (zpBtn) {
    const drawZp = () => {
      const p = parseInt(el('zp-p').value, 10);
      const o = el('zp-out');
      if (!(p >= 2 && p <= 31)) { o.innerHTML = '<div class="error">Zvolte n mezi 2 a 31.</div>'; return; }
      const prime = LA.isPrime(p);
      let t = `<table class="zp-table"><tr><th>·</th>${[...Array(p).keys()].map((j) => `<th>${j}</th>`).join('')}</tr>`;
      for (let i = 0; i < p; i++) {
        t += `<tr><th>${i}</th>`;
        for (let j = 0; j < p; j++) { const v = (i * j) % p; t += `<td class="${v === 1 ? 'one' : ''}">${v}</td>`; }
        t += '</tr>';
      }
      t += '</table>';
      const invs = [];
      for (let a = 1; a < p; a++) { let found = null; for (let b = 1; b < p; b++) if ((a * b) % p === 1) found = b; invs.push(found === null ? `${a}⁻¹ neexistuje` : `${a}⁻¹ = ${found}`); }
      o.innerHTML = `<p>${prime ? `<strong>${p} je prvočíslo</strong> — každý nenulový prvek má inverzi, takže ℤ<sub>${p}</sub> je těleso.` : `<strong>${p} není prvočíslo</strong> — některé nenulové prvky nemají inverzi (a existují dělitelé nuly), takže ℤ<sub>${p}</sub> není těleso.`}</p><p class="hint">${invs.join(' · ')}</p>${t}`;
    };
    zpBtn.addEventListener('click', drawZp);
    drawZp();
  }
})();
