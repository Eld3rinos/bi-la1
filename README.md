# Lineární algebra 1 — interaktivní skripta

Neoficiální interaktivní studijní materiál k předmětu **BI-LA1 (Lineární algebra 1)** na FIT ČVUT.

**Web:** https://eld3rinos.github.io/bi-la1/

## Obsah

- **10 kapitol** — soustavy a GEM, matice, tělesa a ℤₚ, vektorové prostory, lineární nezávislost a báze, hodnost a Frobeniova věta, inverze, determinanty, lineární zobrazení, vlastní čísla.
- Definice, věty, řešené příklady, **kvízy** a cvičení se skrytým řešením.
- **Maticová kalkulačka s postupem** — GEM, (redukovaný) odstupňovaný tvar, hodnost, determinant, inverze, jádro, řešení soustav, vlastní čísla. Počítá přesně se zlomky nad ℚ i modulo prvočíslo nad ℤₚ.
- **Vizualizace** lineárního zobrazení roviny (determinant, vlastní vektory).
- Tahák, tmavý režim, ukládání postupu v prohlížeči.

## Lokální spuštění

Čistě statický web bez build kroku:

```sh
python3 -m http.server
# otevřete http://localhost:8000
```

## Struktura

```
index.html, tools.html, cheatsheet.html
chapters/      kapitoly
css/           styly
js/common.js   layout, navigace, kvízy, KaTeX
js/matrix.js   přesná aritmetika (ℚ, ℤₚ) a eliminace s výpisem kroků
js/tools.js    kalkulačka
js/viz.js      vizualizace 2×2 zobrazení
```

Matematika se vykresluje pomocí [KaTeX](https://katex.org/). Opravy a návrhy jsou vítány přes issues a pull requesty.

> Materiál není spojen s FIT ČVUT ani jí schválen. Rozhodující jsou vždy oficiální přednášky.
