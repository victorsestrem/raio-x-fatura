// Junta tudo: cobranças estranhas, categorias somadas, onde cortar e o raio-x completo.
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;
  const R = emNode
    ? { util: require("./util.js"), bancos: require("./bancos.js"), parcelas: require("./parcelas.js"), categorias: require("./categorias.js") }
    : raiz.RaioX;
  const U = R.util;

  const TARIFA = /\bIOF\b|\bANUIDADE\b|\bJUROS\b|\bMULTA\b|\bENCARGO|\bTARIFA\b|\bSEGURO\b|\bPROTECAO\b|\bAVAL EMERG|\bSAQUE\b/;

  // Repetidas (mesma loja, mesmo valor, mesmo dia, sem parcela) e tarifas.
  function acharEstranhas(transacoes) {
    const compras = transacoes.filter((t) => t.tipo === "compra" && t.secao === "atual");
    const grupos = new Map();
    for (const t of compras) {
      if (t.parcela) continue;
      const k = [t.data.ano, t.data.mes, t.data.dia, U.normalizar(t.descricao), t.valor.toFixed(2)].join("|");
      const g = grupos.get(k) || [];
      g.push(t);
      grupos.set(k, g);
    }
    const repetidas = [...grupos.values()].filter((g) => g.length > 1).map((g) => ({
      tipo: "repetida",
      descricao: g[0].descricao,
      data: g[0].data,
      valor: g[0].valor,
      vezes: g.length,
      excesso: U.centavos(g[0].valor * (g.length - 1)),
    }));
    const tarifas = compras.filter((t) => TARIFA.test(U.normalizar(t.descricao))).map((t) => ({
      tipo: "tarifa",
      descricao: t.descricao,
      data: t.data,
      valor: t.valor,
      vezes: 1,
      excesso: t.valor,
    }));
    return { repetidas, tarifas, total: U.centavos([...repetidas, ...tarifas].reduce((s, e) => s + e.excesso, 0)) };
  }

  // Soma por categoria (só compras da fatura atual).
  function somarCategorias(transacoes) {
    const compras = transacoes.filter((t) => t.tipo === "compra" && t.secao === "atual");
    const total = compras.reduce((s, t) => s + t.valor, 0);
    const mapa = new Map();
    for (const t of compras) {
      const g = mapa.get(t.categoria) || { categoria: t.categoria, total: 0, quantidade: 0 };
      g.total = U.centavos(g.total + t.valor);
      g.quantidade += 1;
      mapa.set(t.categoria, g);
    }
    const lista = [...mapa.values()].sort((a, b) => b.total - a.total)
      .map((g) => Object.assign(g, { parte: total ? g.total / total : 0 }));
    const conhecido = compras.filter((t) => t.categoria !== "Outros").reduce((s, t) => s + t.valor, 0);
    return {
      lista,
      total: U.centavos(total),
      percentualCategorizado: total ? Math.round((conhecido / total) * 100) : 0,
      linhasCategorizadas: compras.filter((t) => t.categoria !== "Outros").length,
      linhasCompras: compras.length,
    };
  }

  // Até 3 sugestões com a maior economia por ano.
  const NAO_CORTAVEL = new Set(["Assinaturas", "Tarifas e juros", "Outros", "Casa e contas", "Saúde", "Educação"]);
  function ondeCortar({ assinaturas, estranhas, categorias }) {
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
      const soma = U.centavos(estranhas.tarifas.reduce((s, t) => s + t.valor, 0));
      opcoes.push({
        titulo: "Cortar tarifas, juros e IOF",
        detalhe: `${U.dinheiro(soma)} nesta fatura. Peça isenção da anuidade e evite compra no exterior e atraso.`,
        porAno: U.centavos(soma * 12),
      });
    }
    if (estranhas.repetidas.length) {
      const soma = U.centavos(estranhas.repetidas.reduce((s, t) => s + t.excesso, 0));
      opcoes.push({
        titulo: "Contestar cobranças repetidas",
        detalhe: `${estranhas.repetidas.length} cobrança(s) iguais no mesmo dia somam ${U.dinheiro(soma)} a mais. Confira e peça estorno ao banco.`,
        porAno: soma,
      });
    }
    const variavel = categorias.lista.find((c) => !NAO_CORTAVEL.has(c.categoria));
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

  // linhas: saída de agruparLinhas de todas as páginas. correcoes: { chave: categoria }
  function analisar(linhas, correcoes = {}, bancoForcado) {
    const fatura = R.bancos.lerFatura(linhas, bancoForcado);
    const transacoes = R.categorias.categorizar(fatura.transacoes, correcoes);
    const ref = fatura.vencimento || referenciaPelasDatas(transacoes);
    const parcelas = R.parcelas.calcularParcelas(transacoes, ref);
    const assinaturas = R.categorias.acharAssinaturas(transacoes);
    const estranhas = acharEstranhas(transacoes);
    const categorias = somarCategorias(transacoes);
    const cortar = ondeCortar({ assinaturas, estranhas, categorias });
    const atuais = transacoes.filter((t) => t.secao === "atual");
    return {
      banco: fatura.banco,
      nomeBanco: fatura.nomeBanco,
      vencimento: fatura.vencimento,
      referencia: ref,
      avisos: fatura.avisos,
      linhasLidas: fatura.linhasLidas,
      transacoes,
      totalCompras: categorias.total,
      creditos: U.centavos(atuais.filter((t) => t.tipo !== "compra").reduce((s, t) => s + t.valor, 0)),
      proximas: transacoes.filter((t) => t.secao === "proximas").length,
      parcelas,
      assinaturas,
      estranhas,
      categorias,
      cortar,
    };
  }

  function referenciaPelasDatas(transacoes) {
    let maior = null;
    for (const t of transacoes) {
      const v = t.data.ano * 12 + t.data.mes;
      if (maior === null || v > maior) maior = v;
    }
    if (maior === null) {
      const d = new Date();
      return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
    }
    return { ano: Math.floor((maior - 1) / 12), mes: ((maior - 1) % 12) + 1 };
  }

  const api = { acharEstranhas, somarCategorias, ondeCortar, analisar };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).analise = api;
})(globalThis);
