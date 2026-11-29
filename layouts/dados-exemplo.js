// Fatura de EXEMPLO, inventada do zero para as variações de layout. Não é fatura de ninguém.
// Lojas e serviços com nome fictício. As contas fecham: categorias somam o total; parcelas e curva batem.
(function (raiz) {
  "use strict";
  const FATURA = {
    banco: "Banco Exemplo",
    mesFatura: "novembro/2026",
    vencimento: "10/12/2026",
    total: 3482.90,
    compras: 48,
    pagamentos: 3,
    categorizado: 91,
    avisos: ["2 lançamentos de próximas faturas ficaram fora da conta deste mês."],
    cortar: [
      { titulo: "Delivery passou de R$ 590 no mês", porAno: 3554.40,
        detalhe: "14 pedidos em apps de comida. Cortar metade deles, por um ano, devolve R$ 3.554,40." },
      { titulo: "5 assinaturas somam R$ 127,60 por mês", porAno: 1531.20,
        detalhe: "Cancelar uma que você não usa já devolve dinheiro todo mês." },
      { titulo: "Anuidade de R$ 19,90 todo mês", porAno: 238.80,
        detalhe: "Muitos bancos tiram a anuidade se você pedir pelo app." },
    ],
    parcelas: {
      totalMes: 1292.30,
      totalFalta: 5421.90,
      itens: [
        { loja: "Geladeira · Loja Inventada", atual: 4, total: 10, valor: 389.90, falta: 2339.40, ultima: "jun/27" },
        { loja: "Notebook · TechFicção", atual: 7, total: 12, valor: 412.50, falta: 2062.50, ultima: "mai/27" },
        { loja: "Passagem · Voa Mais", atual: 2, total: 6, valor: 210.00, falta: 840.00, ultima: "abr/27" },
        { loja: "Sofá · Casa Exemplo", atual: 9, total: 10, valor: 180.00, falta: 180.00, ultima: "jan/27" },
        { loja: "Curso · Aprende Já", atual: 3, total: 3, valor: 99.90, falta: 0, ultima: "dez/26" },
      ],
      // Quanto de parcela entra em cada fatura, a partir desta.
      curva: [
        { mes: "dez/26", valor: 1292.30 }, { mes: "jan/27", valor: 1192.40 }, { mes: "fev/27", valor: 1012.40 },
        { mes: "mar/27", valor: 1012.40 }, { mes: "abr/27", valor: 1012.40 }, { mes: "mai/27", valor: 802.40 },
        { mes: "jun/27", valor: 389.90 }, { mes: "jul/27", valor: 0 },
      ],
      alivio: [
        { mes: "jan/27", menos: 99.90, oque: "sem o curso" },
        { mes: "fev/27", menos: 180.00, oque: "sem o sofá" },
        { mes: "mai/27", menos: 210.00, oque: "sem a passagem" },
        { mes: "jun/27", menos: 412.50, oque: "sem o notebook" },
        { mes: "jul/27", menos: 389.90, oque: "sem a geladeira" },
      ],
    },
    assinaturas: {
      mensal: 127.60, anual: 1531.20,
      lista: [
        { nome: "Streaming Filmes X", mensal: 55.90 },
        { nome: "App Treino Fit", mensal: 29.90 },
        { nome: "Música Y", mensal: 21.90 },
        { nome: "Nuvem Z", mensal: 10.00 },
        { nome: "Jornal Digital", mensal: 9.90 },
      ],
    },
    categorias: [
      { nome: "Parcelas", total: 1292.30 },
      { nome: "Delivery", total: 592.40 },
      { nome: "Mercado", total: 548.20 },
      { nome: "Transporte", total: 311.60 },
      { nome: "Outros", total: 292.20 },
      { nome: "Saúde", total: 184.30 },
      { nome: "Assinaturas", total: 127.60 },
      { nome: "Lazer", total: 112.10 },
      { nome: "Tarifas", total: 22.20 },
    ],
    estranhas: {
      total: 112.10,
      lista: [
        { oque: "Loja Fictícia Online", data: "14/11", valor: 89.90, porque: "cobrada 2 vezes no mesmo dia, mesmo valor", tipo: "repetida" },
        { oque: "Anuidade", data: "03/11", valor: 19.90, porque: "tarifa do cartão", tipo: "tarifa" },
        { oque: "IOF compra internacional", data: "21/11", valor: 2.30, porque: "imposto de compra fora do país", tipo: "tarifa" },
      ],
    },
  };
  // Cada categoria ganha um tom da escala de azul (base.css: --tom-0 é o mais forte).
  FATURA.categorias.forEach((c, i) => { c.parte = c.total / FATURA.total; c.tom = `var(--tom-${i})`; });
  FATURA.assinaturas.lista.forEach((s) => { s.anual = Math.round(s.mensal * 1200) / 100; });

  const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  function el(tag, texto, classe) {
    const e = document.createElement(tag);
    if (texto !== undefined && texto !== null) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
  }
  raiz.Exemplo = {
    FATURA,
    reais: (v) => fmt.format(v),
    pct: (p) => `${Math.round(p * 100)}%`,
    el,
    $: (id) => document.getElementById(id),
    // Componente simples: <ul> de linhas "nome ... valor" (lista em vez de tabela: cabe em 390 px).
    linhas(alvo, itens) {
      itens.forEach(([nome, valor, extra]) => {
        const li = el("li");
        const n = el("span", nome, "l-nome");
        if (extra) n.appendChild(el("small", extra));
        li.appendChild(n);
        li.appendChild(el("span", valor, "l-valor num"));
        alvo.appendChild(li);
      });
    },
  };
})(globalThis);
