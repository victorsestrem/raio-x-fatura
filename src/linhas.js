// Junta os pedaços de texto do pdf.js em linhas reais, pela posição x/y.
// Não confia na ordem do texto: o Itaú, por exemplo, põe duas colunas na mesma altura.
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;

  // itens: o "items" de page.getTextContent() — { str, transform: [a,b,c,d,x,y], width, height }
  function agruparLinhas(itens, pagina = 1) {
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

    return linhas.map((l) => {
      l.pedacos.sort((a, b) => a.x - b.x);
      let texto = "";
      let fimAnterior = null;
      for (const p of l.pedacos) {
        if (fimAnterior !== null) {
          const vao = p.x - fimAnterior;
          // vão maior que ~15% da altura da letra vira espaço
          if (vao > 0.15 * p.h && !texto.endsWith(" ") && !p.s.startsWith(" ")) texto += " ";
        }
        texto += p.s;
        fimAnterior = p.x + p.w;
      }
      return { pagina, y: l.y, texto: texto.replace(/\s+/g, " ").trim() };
    });
  }

  const api = { agruparLinhas };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).linhas = api;
})(globalThis);
