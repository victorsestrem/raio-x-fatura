// Parcelas lidas por código, sem IA (regra 3 do projeto).
// Padrões por banco (docs/PESQUISA.md, seção 2):
//   Nubank   "LOJA - Parcela 3/10"
//   Inter    "LOJA (Parcela 08 de 10)"
//   Itaú     "LOJA 03/10"          (no fim da descrição)
//   Bradesco "LOJA 03/10 CIDADE"   (solto)  e  "LOJA (03/10)" (app)
//   genérico "PARC 03/10", "PARCELA 3 DE 10"
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;
  const U = emNode ? require("./util.js") : raiz.RaioX.util;

  const PADROES = [
    /\s*[-–]?\s*\(?\s*PARCELA\s+(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})\s*\)?/i,
    /\s*[-–]?\s*\(?\s*PARC\.?\s*(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})\s*\)?/i,
    /\s*\((\d{1,2})\/(\d{1,2})\)/,
    /(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/,
  ];

  function valida(atual, total) {
    return Number.isInteger(atual) && Number.isInteger(total) && total >= 2 && total <= 72 &&
      atual >= 1 && atual <= total;
  }

  // "LOJA X - Parcela 3/10" -> { loja: "LOJA X", atual: 3, total: 10 }; sem parcela -> null
  function extrairParcela(descricao) {
    const d = String(descricao);
    for (const re of PADROES) {
      const m = d.match(re);
      if (!m) continue;
      const atual = Number(m[1]);
      const total = Number(m[2]);
      if (!valida(atual, total)) continue;
      const loja = (d.slice(0, m.index) + " " + d.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
      return { loja: loja.replace(/[\s\-–]+$/, ""), atual, total };
    }
    return null;
  }

  // transacoes: as da fatura atual (secao "atual"), com .parcela já preenchida.
  // vencimento: { ano, mes } da fatura. A parcela atual vence nela; a última, "restantes" meses depois.
  function calcularParcelas(transacoes, vencimento) {
    const itens = transacoes
      .filter((t) => t.parcela && t.secao === "atual" && t.valor > 0)
      .map((t) => {
        const restantes = t.parcela.total - t.parcela.atual;
        return {
          loja: t.parcela.loja || t.descricao,
          atual: t.parcela.atual,
          total: t.parcela.total,
          valor: t.valor,
          restantes,
          falta: U.centavos(t.valor * restantes),
          ultima: U.somarMeses(vencimento, restantes),
        };
      })
      .sort((a, b) => a.restantes - b.restantes || b.valor - a.valor);

    const totalMes = U.centavos(itens.reduce((s, i) => s + i.valor, 0));
    const totalFalta = U.centavos(itens.reduce((s, i) => s + i.falta, 0));

    // Alívio: no mês seguinte à última parcela, a fatura cai o valor dela.
    const porMes = new Map();
    for (const i of itens) {
      const quando = U.somarMeses(vencimento, i.restantes + 1);
      const chave = quando.ano * 100 + quando.mes;
      const g = porMes.get(chave) || { mes: quando, cai: 0, quantas: 0, lojas: [] };
      g.cai = U.centavos(g.cai + i.valor);
      g.quantas += 1;
      g.lojas.push(i.loja);
      porMes.set(chave, g);
    }
    const alivio = [...porMes.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);

    // Curva: quanto de parcela entra em cada fatura, desta até a última.
    const maior = itens.reduce((m, i) => Math.max(m, i.restantes), -1);
    const curva = [];
    for (let k = 0; k <= maior; k++) {
      curva.push({
        mes: U.somarMeses(vencimento, k),
        valor: U.centavos(itens.filter((i) => i.restantes >= k).reduce((s, i) => s + i.valor, 0)),
      });
    }

    return { itens, totalMes, totalFalta, alivio, curva };
  }

  function fraseAlivio(g) {
    const n = g.quantas === 1 ? "acaba 1 parcela" : `acabam ${g.quantas} parcelas`;
    return `Em ${U.nomeMes(g.mes)} a fatura cai ${U.dinheiro(g.cai)}: ${n}.`;
  }

  const api = { extrairParcela, calcularParcelas, fraseAlivio };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).parcelas = api;
})(globalThis);
