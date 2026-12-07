'use strict';
/* Exact linear algebra over Q (BigInt fractions) and Z_p, with step logging. */

const LA = (() => {
  const babs = (x) => (x < 0n ? -x : x);
  function bgcd(a, b) { a = babs(a); b = babs(b); while (b) { [a, b] = [b, a % b]; } return a; }

  class Frac {
    constructor(n, d = 1n) {
      if (d === 0n) throw new Error('Dělení nulou');
      if (d < 0n) { n = -n; d = -d; }
      const g = bgcd(n, d) || 1n;
      this.n = n / g; this.d = d / g;
    }
  }

  function parseRational(s) {
    s = s.trim();
    if (!s) throw new Error('Prázdný prvek');
    let m;
    if ((m = s.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/))) {
      if (BigInt(m[2]) === 0n) throw new Error(`Dělení nulou v "${s}"`);
      return new Frac(BigInt(m[1]), BigInt(m[2]));
    }
    if ((m = s.match(/^([+-]?)(\d*)\.(\d+)$/))) {
      const sign = m[1] === '-' ? -1n : 1n;
      return new Frac(sign * BigInt((m[2] || '0') + m[3]), 10n ** BigInt(m[3].length));
    }
    if (/^[+-]?\d+$/.test(s)) return new Frac(BigInt(s));
    throw new Error(`Prvek "${s}" nelze přečíst — použijte celá čísla, zlomky jako 3/4 nebo desetinná čísla jako 0.5`);
  }

  const QF = {
    name: 'Q', texName: '\\mathbb{Q}', isQ: true,
    zero: () => new Frac(0n), one: () => new Frac(1n), fromInt: (k) => new Frac(BigInt(k)),
    add: (a, b) => new Frac(a.n * b.d + b.n * a.d, a.d * b.d),
    sub: (a, b) => new Frac(a.n * b.d - b.n * a.d, a.d * b.d),
    mul: (a, b) => new Frac(a.n * b.n, a.d * b.d),
    div: (a, b) => { if (b.n === 0n) throw new Error('Dělení nulou'); return new Frac(a.n * b.d, a.d * b.n); },
    neg: (a) => new Frac(-a.n, a.d),
    isZero: (a) => a.n === 0n, isOne: (a) => a.n === 1n && a.d === 1n,
    eq: (a, b) => a.n === b.n && a.d === b.d,
    isNeg: (a) => a.n < 0n,
    parse: parseRational,
    toTeX: (a) => (a.d === 1n ? a.n.toString() : (a.n < 0n ? '-' : '') + `\\frac{${babs(a.n)}}{${a.d}}`),
    toStr: (a) => (a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`),
  };

  function isPrime(p) { if (!Number.isInteger(p) || p < 2) return false; for (let i = 2; i * i <= p; i++) if (p % i === 0) return false; return true; }

  function makeZp(p) {
    if (!isPrime(p)) throw new Error(`${p} není prvočíslo, takže ℤ${p} není těleso`);
    const P = BigInt(p);
    const mod = (x) => ((x % P) + P) % P;
    const inv = (a) => {
      let r0 = P, r1 = mod(a), t0 = 0n, t1 = 1n;
      while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [t0, t1] = [t1, t0 - q * t1]; }
      if (r0 !== 1n) throw new Error('Dělení nulou');
      return mod(t0);
    };
    return {
      name: `Z${p}`, texName: `\\mathbb{Z}_{${p}}`, p, isQ: false,
      zero: () => 0n, one: () => 1n, fromInt: (k) => mod(BigInt(k)),
      add: (a, b) => mod(a + b), sub: (a, b) => mod(a - b), mul: (a, b) => mod(a * b),
      div: (a, b) => { if (b === 0n) throw new Error('Dělení nulou'); return mod(a * inv(b)); },
      inv, neg: (a) => mod(-a),
      isZero: (a) => a === 0n, isOne: (a) => a === 1n, eq: (a, b) => a === b, isNeg: () => false,
      parse: (s) => {
        const q = parseRational(s);
        if (mod(q.d) === 0n) throw new Error(`Jmenovatel v "${s}" je dělitelný ${p}`);
        return mod(mod(q.n) * inv(mod(q.d)));
      },
      toTeX: (a) => a.toString(), toStr: (a) => a.toString(),
    };
  }

  /* ---------- Parsing & formatting ---------- */
  function parseMatrix(text, F) {
    const lines = text.split(/\n|;/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Matice je prázdná');
    let bar = null; let barRows = 0;
    const rows = lines.map((line) => {
      const parts = line.split('|');
      if (parts.length > 2) throw new Error('V každém řádku smí být nejvýše jeden znak |');
      const tok = (s) => s.trim().split(/[\s,]+/).filter(Boolean);
      const left = tok(parts[0]);
      if (parts.length === 2) {
        barRows++;
        if (bar === null) bar = left.length;
        else if (bar !== left.length) throw new Error('Oddělovač | musí být ve všech řádcích na stejné pozici');
      }
      return [...left, ...(parts[1] ? tok(parts[1]) : [])].map(F.parse);
    });
    if (barRows && barRows !== rows.length) throw new Error('Oddělovač | musí mít buď všechny řádky, nebo žádný');
    const n = rows[0].length;
    if (!rows.every((r) => r.length === n)) throw new Error('Všechny řádky musí mít stejný počet prvků');
    if (n === 0) throw new Error('Matice nemá žádné sloupce');
    return { rows, bar };
  }

  const clone = (A) => A.map((r) => r.slice());

  function texMatrix(A, F, bar = null) {
    if (!A.length || !A[0].length) return '\\emptyset';
    const n = A[0].length;
    const spec = bar === null || bar <= 0 || bar >= n ? 'c'.repeat(n) : 'c'.repeat(bar) + '|' + 'c'.repeat(n - bar);
    const body = A.map((r) => r.map(F.toTeX).join(' & ')).join(' \\\\ ');
    return `\\left(\\begin{array}{${spec}}${body}\\end{array}\\right)`;
  }
  const texVector = (v, F) => texMatrix(v.map((x) => [x]), F);

  function coefTeX(c, F) {
    if (F.isOne(c)) return '';
    const t = F.toTeX(c);
    return t + '\\,';
  }
  function addOpTeX(i, r, f, F) {
    let sign = '-', c = f;
    if (F.isNeg(f)) { sign = '+'; c = F.neg(f); }
    return `R_{${i + 1}} \\to R_{${i + 1}} ${sign} ${coefTeX(c, F)}R_{${r + 1}}`;
  }

  /* ---------- Gaussian elimination ---------- */
  // mode: 'ref' (forward phase, no scaling) or 'rref' (Gauss–Jordan)
  function eliminate(A0, F, { mode = 'rref', maxCol = null } = {}) {
    const A = clone(A0); const m = A.length, n = A[0].length;
    const last = maxCol ?? n;
    const steps = []; const pivots = []; let r = 0, swaps = 0;
    for (let c = 0; c < last && r < m; c++) {
      let p = -1;
      for (let i = r; i < m; i++) if (!F.isZero(A[i][c])) { p = i; break; }
      if (p < 0) continue;
      if (p !== r) {
        [A[p], A[r]] = [A[r], A[p]]; swaps++;
        steps.push({ ops: [`R_{${r + 1}} \\leftrightarrow R_{${p + 1}}`], M: clone(A) });
      }
      if (mode === 'rref' && !F.isOne(A[r][c])) {
        const s = F.div(F.one(), A[r][c]);
        A[r] = A[r].map((x) => F.mul(x, s));
        steps.push({ ops: [`R_{${r + 1}} \\to ${F.toTeX(s)}\\cdot R_{${r + 1}}`], M: clone(A) });
      }
      const ops = [];
      for (let i = mode === 'rref' ? 0 : r + 1; i < m; i++) {
        if (i === r || F.isZero(A[i][c])) continue;
        const f = F.div(A[i][c], A[r][c]);
        A[i] = A[i].map((x, j) => F.sub(x, F.mul(f, A[r][j])));
        ops.push(addOpTeX(i, r, f, F));
      }
      if (ops.length) steps.push({ ops, M: clone(A) });
      pivots.push(c); r++;
    }
    return { A, steps, pivots, rank: r, swaps };
  }

  function rank(A, F) { return eliminate(A, F, { mode: 'ref' }).rank; }

  function determinant(A, F) {
    const n = A.length;
    if (A[0].length !== n) throw new Error('Determinant je definován jen pro čtvercové matice');
    const res = eliminate(A, F, { mode: 'ref' });
    let det = F.zero(); let diag = [];
    if (res.rank === n) {
      det = F.one();
      for (let i = 0; i < n; i++) { det = F.mul(det, res.A[i][i]); diag.push(res.A[i][i]); }
      if (res.swaps % 2) det = F.neg(det);
    }
    return { det, diag, ...res };
  }

  function identity(n, F) { return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? F.one() : F.zero()))); }

  function inverse(A, F) {
    const n = A.length;
    if (A[0].length !== n) throw new Error('Inverzi mohou mít jen čtvercové matice');
    const I = identity(n, F);
    const aug = A.map((r, i) => [...r, ...I[i]]);
    const res = eliminate(aug, F, { mode: 'rref', maxCol: n });
    const regular = res.rank === n;
    return { regular, inv: regular ? res.A.map((r) => r.slice(n)) : null, aug, ...res };
  }

  function multiply(A, B, F) {
    if (A[0].length !== B.length) throw new Error(`Nelze násobit: A má ${A[0].length} sloupců, ale B má ${B.length} řádků`);
    return A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => F.add(s, F.mul(a, B[k][j])), F.zero())));
  }

  // basis of the kernel from an RREF matrix R of a matrix with nCols columns
  function kernelFromRREF(R, pivots, nCols, F) {
    const piv = pivots.filter((c) => c < nCols);
    const free = [];
    for (let j = 0; j < nCols; j++) if (!piv.includes(j)) free.push(j);
    const basis = free.map((f) => {
      const v = Array.from({ length: nCols }, () => F.zero());
      v[f] = F.one();
      piv.forEach((pc, k) => { v[pc] = F.neg(R[k][f]); });
      return v;
    });
    return { basis, free, piv };
  }

  function kernel(A, F) {
    const res = eliminate(A, F, { mode: 'rref' });
    return { ...res, ...kernelFromRREF(res.A, res.pivots, A[0].length, F) };
  }

  // Solve augmented system [A|b]
  function solve(Ab, F) {
    const n = Ab[0].length - 1;
    if (n < 1) throw new Error('Rozšířená matice musí mít alespoň 2 sloupce');
    const res = eliminate(Ab, F, { mode: 'rref' });
    const rankA = res.pivots.filter((c) => c < n).length;
    const consistent = !res.pivots.includes(n);
    let particular = null, ker = null;
    if (consistent) {
      particular = Array.from({ length: n }, () => F.zero());
      res.pivots.forEach((pc, k) => { particular[pc] = res.A[k][n]; });
      ker = kernelFromRREF(res.A, res.pivots, n, F);
    }
    return { ...res, n, rankA, rankAb: res.rank, consistent, particular, ker };
  }

  /* ---------- Polynomials (coefficient arrays, lowest degree first) ---------- */
  function polyTeX(c, F, v = '\\lambda') {
    const terms = [];
    for (let k = c.length - 1; k >= 0; k--) {
      const a = c[k];
      if (F.isZero(a)) continue;
      const neg = F.isNeg(a); const abs = neg ? F.neg(a) : a;
      let s = (k === 0 || !F.isOne(abs)) ? F.toTeX(abs) : '';
      if (k >= 1) s += k === 1 ? v : `${v}^{${k}}`;
      terms.push({ neg, s });
    }
    if (!terms.length) return '0';
    return terms.map((t, i) => (i === 0 ? (t.neg ? '-' : '') + t.s : (t.neg ? ' - ' : ' + ') + t.s)).join('');
  }

  // Faddeev–LeVerrier: coefficients of det(λI − A), over Q
  function charPolyQ(A) {
    const F = QF; const n = A.length;
    const c = Array(n + 1).fill(null); c[n] = F.one();
    let M = A.map((r) => r.map(() => F.zero()));
    for (let k = 1; k <= n; k++) {
      const AM = multiply(A, M, F);
      M = AM.map((r, i) => r.map((x, j) => (i === j ? F.add(x, c[n - k + 1]) : x)));
      const AMk = multiply(A, M, F);
      let tr = F.zero(); for (let i = 0; i < n; i++) tr = F.add(tr, AMk[i][i]);
      c[n - k] = F.neg(F.div(tr, F.fromInt(k)));
    }
    return c;
  }

  function divisors(x) {
    x = babs(x); const out = [];
    for (let d = 1n; d * d <= x; d++) if (x % d === 0n) { out.push(d); if (d * d !== x) out.push(x / d); }
    return out;
  }

  // rational roots of polynomial with Frac coefficients (lowest first), with multiplicities
  function rationalRoots(coeffs) {
    const F = QF;
    let p = coeffs.slice();
    const roots = [];
    const evalAt = (poly, x) => poly.reduceRight((acc, a) => F.add(F.mul(acc, x), a), F.zero());
    const deflate = (poly, x) => { // divide by (λ − x)
      const n = poly.length - 1; const q = Array(n).fill(F.zero());
      let acc = F.zero();
      for (let k = n; k >= 1; k--) { acc = F.add(F.mul(acc, x), poly[k]); q[k - 1] = acc; }
      return q;
    };
    const add = (x) => { const r = roots.find((t) => F.eq(t.value, x)); r ? r.mult++ : roots.push({ value: x, mult: 1 }); };
    while (p.length > 1 && F.isZero(p[0])) { add(F.zero()); p = p.slice(1); }
    let incomplete = false;
    let changed = true;
    while (p.length > 1 && changed) {
      changed = false;
      const l = p.reduce((acc, a) => { const g = bgcd(acc, a.d); return (acc / g) * a.d; }, 1n);
      const ints = p.map((a) => (a.n * l) / a.d);
      const a0 = ints[0], an = ints[ints.length - 1];
      if (babs(a0) > 10n ** 12n || babs(an) > 10n ** 12n) { incomplete = true; break; }
      const P = divisors(a0), Qd = divisors(an);
      outer: for (const pp of P) for (const qq of Qd) for (const s of [1n, -1n]) {
        const x = new Frac(s * pp, qq);
        if (F.isZero(evalAt(p, x))) { add(x); p = deflate(p, x); changed = true; break outer; }
      }
    }
    roots.sort((a, b) => Number(a.value.n * b.value.d - b.value.n * a.value.d));
    return { roots, rest: p, incomplete };
  }

  function subLambda(A, lam, F) { return A.map((r, i) => r.map((x, j) => (i === j ? F.sub(x, lam) : x))); }

  return {
    Frac, QF, makeZp, isPrime, parseMatrix, texMatrix, texVector, eliminate, rank, determinant,
    identity, inverse, multiply, kernel, solve, charPolyQ, rationalRoots, polyTeX, subLambda, clone,
  };
})();
