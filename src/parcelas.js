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

  /** "LOJA X - Parcela 3/10" -> { loja: "LOJA X", atual: 3, total: 10 }; sem parcela -> null. */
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

  const mesmoValor = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) < 0.005;
  const chaveCompra = (t) => `${t.data ? `${t.data.dia}/${t.data.mes}` : ""}|${U.normalizar(t.parcela.loja)}|${t.parcela.total}`;

  // Estorno de parcela ("CANC PARCELA 02/06 -28,11") desfaz a compra da mesma data, mesma parcela k/n e
  // mesmo valor. A loja não entra: o banco troca o nome dela pelo texto do estorno.
  function tirarEstornadas(compras, creditos) {
    const sobra = compras.slice();
    for (const c of creditos) {
      const k = sobra.findIndex((t) => t.parcela.atual === c.parcela.atual && t.parcela.total === c.parcela.total &&
        mesmoValor(t.valor, c.valor) && (!t.data || !c.data || (t.data.dia === c.data.dia && t.data.mes === c.data.mes)));
      if (k >= 0) sobra.splice(k, 1);
    }
    return sobra;
  }

  /**
   * Parcelas da fatura: itens (quanto falta e quando acaba), total do mês, total que falta,
   * alívio (em que mês a fatura cai e quanto) e curva (quanto de parcela entra em cada fatura).
   * Uma compra pode ter mais de uma parcela lançada nesta fatura (adiantadas): elas viram um item só,
   * contado pela maior parcela já lançada. As que faltam valem o que a lista "próximas faturas" mostra, quando mostra.
   * @param {object[]} transacoes todas as da fatura, com .parcela já preenchida (compra e estorno)
   * @param {{ano: number, mes: number}} vencimento a parcela atual vence nele; a última, "restantes" meses depois
   */
  function calcularParcelas(transacoes, vencimento) {
    const comParcela = transacoes.filter((t) => t.parcela && t.secao === "atual");
    const compras = tirarEstornadas(comParcela.filter((t) => t.valor > 0), comParcela.filter((t) => t.valor < 0));
    const proximas = new Map();
    for (const t of transacoes) {
      if (t.parcela && t.secao === "proximas" && t.valor > 0) proximas.set(`${chaveCompra(t)}|${t.parcela.atual}`, t.valor);
    }

    // Duas compras iguais no mesmo dia (mesma parcela repetida) não se juntam: cada linha é uma compra.
    const grupos = [...U.agrupar(compras, chaveCompra)].flatMap(([chave, g]) =>
      new Set(g.map((t) => t.parcela.atual)).size === g.length ? [[chave, g]] : g.map((t) => [chave, [t]]));
    const itens = grupos
      .map(([chave, g]) => {
        const ultimaLancada = g.reduce((m, t) => (t.parcela.atual > m.parcela.atual ? t : m));
        const atual = ultimaLancada.parcela.atual;
        const total = ultimaLancada.parcela.total;
        const restantes = total - atual;
        const seguinte = proximas.get(`${chave}|${atual + 1}`);
        const valor = ultimaLancada.valor;
        const valorDepois = restantes > 0 && seguinte != null ? seguinte : valor;
        return {
          loja: ultimaLancada.parcela.loja || ultimaLancada.descricao,
          atual,
          total,
          valor,
          noMes: U.centavos(g.reduce((s, t) => s + t.valor, 0)),
          valorDepois,
          restantes,
          falta: U.centavos(valorDepois * restantes),
          ultima: U.somarMeses(vencimento, restantes),
        };
      })
      .sort((a, b) => a.restantes - b.restantes || b.valor - a.valor);

    const totalMes = U.centavos(itens.reduce((s, i) => s + i.noMes, 0));
    const totalFalta = U.centavos(itens.reduce((s, i) => s + i.falta, 0));

    // Alívio: no mês seguinte à última parcela, a fatura cai o valor dela.
    const alivio = [...U.agrupar(itens, (i) => i.restantes + 1)]
      .sort((a, b) => a[0] - b[0])
      .map(([depois, g]) => ({
        mes: U.somarMeses(vencimento, depois),
        cai: U.centavos(g.reduce((s, i) => s + (i.restantes ? i.valorDepois : i.noMes), 0)),
        quantas: g.length,
      }));

    // Curva: quanto de parcela entra em cada fatura, desta até a última.
    const maior = itens.reduce((m, i) => Math.max(m, i.restantes), -1);
    const curva = [];
    for (let k = 0; k <= maior; k++) {
      curva.push({
        mes: U.somarMeses(vencimento, k),
        valor: U.centavos(itens.filter((i) => i.restantes >= k).reduce((s, i) => s + (k === 0 ? i.noMes : i.valorDepois), 0)),
      });
    }

    return { itens, totalMes, totalFalta, alivio, curva };
  }

  /** Frase de um mês de alívio: "Em março de 2027 a fatura cai R$ 120,00: acaba 1 parcela." */
  function fraseAlivio(g) {
    const n = g.quantas === 1 ? "acaba 1 parcela" : `acabam ${g.quantas} parcelas`;
    return `Em ${U.nomeMes(g.mes)} a fatura cai ${U.dinheiro(g.cai)}: ${n}.`;
  }

  const api = { extrairParcela, calcularParcelas, fraseAlivio };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).parcelas = api;
})(globalThis);
