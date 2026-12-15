// Junta os pedaços de texto do pdf.js em linhas reais, pela posição x/y.
// Não confia na ordem do texto: o Itaú, por exemplo, põe duas colunas na mesma altura.
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;

  /**
   * Junta os pedaços de texto de uma página em linhas, de cima para baixo.
   * @param {{str: string, transform: number[], width: number, height: number}[]} itens os "items" do pdf.js
   * @returns {{texto: string, partes: {x: number, i: number}[]}[]} partes: onde começa cada pedaço (x na página, i no texto)
   */
  function agruparLinhas(itens) {
    const pedacos = [];
    for (const it of itens) {
      if (!it || typeof it.str !== "string" || it.str.trim() === "") continue;
      const t = it.transform || [1, 0, 0, 1, 0, 0];
      const h = Math.abs(it.height) || Math.hypot(t[2], t[3]) || 10;
      pedacos.push({ x: t[4], y: t[5], w: it.width || 0, h, s: it.str });
    }
    // PDF conta y de baixo para cima: maior y = mais no alto da página.
    pedacos.sort((a, b) => b.y - a.y || a.x - b.x);

    const linhas = [];
    let atual = null;
    for (const p of pedacos) {
      const tolerancia = Math.max(1.5, 0.5 * Math.min(p.h, atual ? atual.h : p.h));
      if (atual && Math.abs(p.y - atual.y) <= tolerancia) {
        atual.pedacos.push(p);
      } else {
        atual = { y: p.y, h: p.h, pedacos: [p] };
        linhas.push(atual);
      }
    }

    // Cada linha guarda, além do texto, onde começa cada pedaço: { x, i } (i = posição no texto).
    // O Itaú imprime a categoria embaixo da loja, alinhada com ela: é o x que liga uma à outra.
    return linhas.map((l) => {
      l.pedacos.sort((a, b) => a.x - b.x);
      let texto = "";
      let fimAnterior = null;
      const partes = [];
      for (const p of l.pedacos) {
        let s = p.s.replace(/\s+/g, " ");
        if (fimAnterior !== null) {
          const vao = p.x - fimAnterior;
          // vão maior que ~15% da altura da letra vira espaço
          if (vao > 0.15 * p.h && !texto.endsWith(" ") && !s.startsWith(" ")) texto += " ";
        }
        if (!texto || texto.endsWith(" ")) s = s.replace(/^ /, "");
        if (s) {
          partes.push({ x: p.x, i: texto.length + (s.startsWith(" ") ? 1 : 0) });
          texto += s;
        }
        fimAnterior = p.x + p.w;
      }
      return { texto: texto.trimEnd(), partes };
    });
  }

  const api = { agruparLinhas };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).linhas = api;
})(globalThis);
