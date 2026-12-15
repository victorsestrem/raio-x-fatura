// Junta tudo: cobranças estranhas, categorias somadas, onde cortar e o raio-x completo.
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;
  const R = emNode
    ? { util: require("./util.js"), bancos: require("./bancos.js"), parcelas: require("./parcelas.js"), categorias: require("./categorias.js") }
    : raiz.RaioX;
  const U = R.util;

  /**
   * Cobranças estranhas: repetidas (mesma loja, mesmo valor, mesmo dia, sem parcela) e tarifas.
   * Tarifa é o que ficou na categoria "Tarifas e juros": a mesma regra das barras, e a correção da pessoa vale aqui também.
   * Item de valor zero não é cobrança: não entra como "item para conferir".
   * @param {object[]} todas só as compras da fatura atual (analisar filtra uma vez e passa adiante)
   */
  function acharEstranhas(todas) {
    const compras = todas.filter((t) => t.valor > 0);
    const grupos = U.agrupar(compras.filter((t) => !t.parcela),
      (t) => [t.data.ano, t.data.mes, t.data.dia, U.normalizar(t.descricao), t.valor.toFixed(2)].join("|"));
    const repetidas = [...grupos.values()].filter((g) => g.length > 1).map((g) => ({
      tipo: "repetida",
      descricao: g[0].descricao,
      data: g[0].data,
      valor: g[0].valor,
      vezes: g.length,
      excesso: U.centavos(g[0].valor * (g.length - 1)),
    }));
    const tarifas = compras.filter((t) => t.categoria === "Tarifas e juros").map((t) => ({
      tipo: "tarifa",
      descricao: t.descricao,
      data: t.data,
      valor: t.valor,
      vezes: 1,
      excesso: t.valor,
    }));
    const somar = (lista) => U.centavos(lista.reduce((s, e) => s + e.excesso, 0));
    const soma = { repetidas: somar(repetidas), tarifas: somar(tarifas) };
    return { repetidas, tarifas, soma, total: U.centavos(soma.repetidas + soma.tarifas) };
  }

  /** Soma por categoria, da maior para a menor, com a parte de cada uma e o % que saiu de "Outros". */
  function somarCategorias(compras) {
    const total = compras.reduce((s, t) => s + t.valor, 0);
    const lista = [...U.agrupar(compras, (t) => t.categoria)]
      .map(([categoria, g]) => ({ categoria, total: U.centavos(g.reduce((s, t) => s + t.valor, 0)) }))
      .sort((a, b) => b.total - a.total)
      .map((g) => Object.assign(g, { parte: total ? g.total / total : 0 }));
    const conhecido = compras.filter((t) => t.categoria !== "Outros").reduce((s, t) => s + t.valor, 0);
    return {
      lista,
      total: U.centavos(total),
      percentualCategorizado: total ? Math.round((conhecido / total) * 100) : 0,
    };
  }

  // Categorias que não se cortam "gastando menos": contas fixas, saúde, educação e o que não tem categoria.
  const NAO_CORTAVEL = new Set(["Assinaturas", "Tarifas e juros", "Outros", "Casa e contas", "Saúde", "Educação"]);
  /**
   * Até 3 sugestões de corte, da maior economia por ano para a menor.
   * semParcela (opcional): as categorias sem as parcelas. Parcela já contratada não se corta gastando menos,
   * então o "gastar 20% menos" olha só para o que foi comprado à vista.
   */
  function ondeCortar({ assinaturas, estranhas, categorias, semParcela }) {
    const opcoes = [];
    if (assinaturas.lista.length) {
      const nomes = assinaturas.lista.slice(0, 4).map((a) => a.nome).join(", ");
      opcoes.push({
        titulo: `Rever ${assinaturas.lista.length === 1 ? "a assinatura" : `as ${assinaturas.lista.length} assinaturas`}`,
        detalhe: `${nomes}${assinaturas.lista.length > 4 ? "…" : ""}: ${U.dinheiro(assinaturas.mensal)} por mês. Cancele as que você não usa.`,
        porAno: assinaturas.anual,
      });
    }
    if (estranhas.tarifas.length) {
      opcoes.push({
        titulo: "Cortar tarifas, juros e IOF",
        detalhe: `${U.dinheiro(estranhas.soma.tarifas)} nesta fatura. Peça isenção da anuidade e evite compra no exterior e atraso.`,
        porAno: U.centavos(estranhas.soma.tarifas * 12),
      });
    }
    if (estranhas.repetidas.length) {
      opcoes.push({
        titulo: "Contestar cobranças repetidas",
        detalhe: `${estranhas.repetidas.length} cobrança(s) iguais no mesmo dia somam ${U.dinheiro(estranhas.soma.repetidas)} a mais. Confira e peça estorno ao banco.`,
        porAno: estranhas.soma.repetidas,
      });
    }
    const variavel = (semParcela || categorias).lista.find((c) => !NAO_CORTAVEL.has(c.categoria));
    if (variavel) {
      const corte = U.centavos(variavel.total * 0.2);
      opcoes.push({
        titulo: `Gastar 20% menos em ${variavel.categoria}`,
        detalhe: `Foi a maior categoria que dá para reduzir: ${U.dinheiro(variavel.total)}. 20% a menos são ${U.dinheiro(corte)} por mês.`,
        porAno: U.centavos(corte * 12),
      });
    }
    return opcoes.filter((o) => o.porAno > 0).sort((a, b) => b.porAno - a.porAno).slice(0, 3);
  }

  /**
   * O raio-x completo de uma fatura: transações categorizadas, parcelas, assinaturas, estranhas, categorias e onde cortar.
   * @param {{texto: string}[]} linhas saída de agruparLinhas de todas as páginas
   * @param {Object<string, string>} [correcoes] { chaveDaLoja: categoria }
   * @param {string} [bancoForcado] pula a detecção (testes)
   * @param {Date} [hoje]
   */
  function analisar(linhas, correcoes = {}, bancoForcado, hoje = new Date()) {
    const fatura = R.bancos.lerFatura(linhas, bancoForcado, hoje);
    const transacoes = R.categorias.categorizar(fatura.transacoes, correcoes);
    const ref = fatura.vencimento || referenciaPelasDatas(transacoes, hoje);
    const parcelas = R.parcelas.calcularParcelas(transacoes, ref);
    const assinaturas = R.categorias.acharAssinaturas(transacoes);
    const compras = transacoes.filter((t) => t.tipo === "compra" && t.secao === "atual");
    const estranhas = acharEstranhas(compras);
    const categorias = somarCategorias(compras);
    const semParcela = somarCategorias(compras.filter((t) => !t.parcela));
    const cortar = ondeCortar({ assinaturas, estranhas, categorias, semParcela });
    return {
      banco: fatura.banco,
      nomeBanco: fatura.nomeBanco,
      vencimento: fatura.vencimento,
      avisos: fatura.avisos,
      transacoes,
      compras,
      totalCompras: categorias.total,
      proximas: transacoes.filter((t) => t.secao === "proximas").length,
      parcelas,
      assinaturas,
      estranhas,
      categorias,
      cortar,
    };
  }

  // Sem vencimento: o mês da compra mais recente (sem compra nenhuma, o mês de hoje).
  function referenciaPelasDatas(transacoes, hoje) {
    if (!transacoes.length) {
      return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 };
    }
    // Laço, sem espalhar a lista dentro do Math.max: lista enorme estouraria a pilha (QA-029).
    const maior = transacoes.reduce((m, t) => Math.max(m, t.data.ano * 12 + t.data.mes), -Infinity);
    return { ano: Math.floor((maior - 1) / 12), mes: ((maior - 1) % 12) + 1 };
  }

  const api = { acharEstranhas, somarCategorias, ondeCortar, analisar };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).analise = api;
})(globalThis);
