// Contas de parcelas canceladas, créditos, cortes e a categoria que o Itaú imprime. Linhas fictícias.
const test = require("node:test");
const assert = require("node:assert/strict");
const { agruparLinhas } = require("../src/linhas.js");
const { lerFatura } = require("../src/bancos.js");
const { extrairParcela, calcularParcelas } = require("../src/parcelas.js");
const C = require("../src/categorias.js");
const A = require("../src/analise.js");

const L = (...textos) => textos.map((texto) => ({ texto }));
const item = (str, x, y, w) => ({
  str,
  transform: [8, 0, 0, 8, x, y],
  width: w ?? str.length * 4,
  height: 8,
});
const dia = (d, m) => ({ dia: d, mes: m, ano: 2026 });
const lanc = (descricao, valor, data, extra = {}) =>
  Object.assign(
    {
      descricao,
      valor,
      data,
      secao: "atual",
      tipo: valor < 0 ? "credito" : "compra",
      parcela: extrairParcela(descricao),
    },
    extra,
  );
const venc = { ano: 2026, mes: 12 };

test("linhas guardam o x de cada pedaço e a posição dele no texto", () => {
  const [l] = agruparLinhas([
    item("10/11", 40, 700, 20),
    item("LOJA  INVENTADA", 70, 700, 60),
    item("50,00", 200, 700, 20),
  ]);
  assert.equal(l.texto, "10/11 LOJA INVENTADA 50,00");
  assert.deepEqual(l.partes, [
    { x: 40, i: 0 },
    { x: 70, i: 6 },
    { x: 200, i: 21 },
  ]);
});

test("Itaú: a categoria da linha de baixo vai para a compra da mesma coluna, mesmo com as colunas misturadas", () => {
  const linhas = agruparLinhas([
    item("Itaú Unibanco - Itaucard", 40, 800),
    item("Vencimento: 10/12/2026", 40, 790),
    // coluna da esquerda (data em 40, loja em 70) e da direita (data em 300, loja em 330), alturas trocadas
    item("05/11", 40, 700),
    item("PADARIA FICTICIA", 70, 700),
    item("20,00", 200, 700),
    item("06/11", 300, 696),
    item("LOJA DE ROUPA X 02/03", 330, 696),
    item("90,00", 480, 696),
    item("restaurante SAO PAULO", 70, 691),
    item("vestuário OSASCO", 330, 687),
    item("07/11", 40, 682),
    item("POSTO INVENTADO", 70, 682),
    item("150,00", 200, 682),
    item("08/11", 300, 678),
    item("SEM CATEGORIA FICTICIA", 330, 678),
    item("30,00", 480, 678),
    item("AUTOMOBILE CIDADE", 70, 673),
    item("outros CIDADE", 330, 669),
  ]);
  const f = lerFatura(linhas);
  const cat = Object.fromEntries(
    f.transacoes.map((t) => [t.descricao, t.categoriaBanco]),
  );
  assert.deepEqual(cat, {
    "PADARIA FICTICIA": "Alimentação",
    "LOJA DE ROUPA X 02/03": "Compras",
    "POSTO INVENTADO": "Transporte",
    "SEM CATEGORIA FICTICIA": null, // "outros" do banco não diz nada: fica para o dicionário
  });
});

test("categoria do banco vem depois da correção da pessoa e antes do dicionário", () => {
  const t = {
    descricao: "UBER INVENTADO",
    valor: 10,
    parcela: null,
    categoriaBanco: "Lazer e viagem",
  };
  assert.equal(C.categorizar([t])[0].categoria, "Lazer e viagem");
  assert.equal(C.categorizar([t])[0].origemCategoria, "banco");
  const correcao = { [C.chaveLoja("UBER INVENTADO")]: "Transporte" };
  assert.equal(C.categorizar([t], correcao)[0].categoria, "Transporte");
  assert.equal(
    C.categorizar([{ ...t, categoriaBanco: null }])[0].categoria,
    "Transporte",
  ); // dicionário
  assert.equal(
    C.categorizar([{ ...t, categoriaBanco: "Inventada" }])[0].origemCategoria,
    "dicionario",
  );
});

test("crédito pela palavra: CANC, CANCELAMENTO e CREDITO PROV, mesmo sem sinal", () => {
  const f = lerFatura(
    L(
      "Itaú Unibanco - Itaucard",
      "Vencimento: 10/12/2026",
      "29/11 CANC PARCELA S 02/06 28,11",
      "26/11 CANCELAMENTO DE COMPRA 84,46",
      "30/11 CREDITO PROV CONTESTACA 168,69",
      "30/11 CANCUN HOTEL FICTICIO 300,00",
    ),
  );
  assert.deepEqual(
    f.transacoes.map((t) => [t.tipo, t.valor]),
    [
      ["credito", -28.11],
      ["credito", -84.46],
      ["credito", -168.69],
      ["compra", 300],
    ],
  );
  assert.deepEqual(f.transacoes[0].parcela, {
    loja: "CANC PARCELA S",
    atual: 2,
    total: 6,
  }); // estorno guarda a parcela
});

test("parcela estornada sai da conta: compra de 6x lançada inteira e cancelada linha a linha", () => {
  const d = dia(29, 11);
  const lancadas = [lanc("LOJA FICTICIA 01/06", 28.14, d)];
  const estornos = [lanc("CANC PARCELA S 01/06", -28.14, d)];
  for (let k = 2; k <= 6; k++) {
    lancadas.push(lanc(`LOJA FICTICIA 0${k}/06`, 28.11, d));
    estornos.push(lanc(`CANC PARCELA S 0${k}/06`, -28.11, d));
  }
  const outra = lanc("OUTRA LOJA 02/04", 50, dia(3, 11));
  const r = calcularParcelas([...lancadas, ...estornos, outra], venc);
  assert.equal(r.itens.length, 1);
  assert.equal(r.totalMes, 50);
  assert.equal(r.totalFalta, 100);
  assert.deepEqual(
    r.curva.map((c) => c.valor),
    [50, 50, 50],
  );
});

test("estorno só desfaz compra da mesma data, mesma parcela e mesmo valor", () => {
  const r = calcularParcelas(
    [
      lanc("LOJA FICTICIA 01/03", 40, dia(5, 11)),
      lanc("CANC PARCELA 01/03", -40, dia(6, 11)), // outra data
      lanc("CANC PARCELA 02/03", -40, dia(5, 11)), // outra parcela
      lanc("CANC PARCELA 01/03", -39, dia(5, 11)), // outro valor
    ],
    venc,
  );
  assert.equal(r.itens.length, 1);
  assert.equal(r.totalFalta, 80);
});

test("parcelas adiantadas da mesma compra viram um item, contado pela maior parcela já lançada", () => {
  const d = dia(10, 11);
  const r = calcularParcelas(
    [
      lanc("CURSO INVENTADO 03/10", 100, d),
      lanc("CURSO INVENTADO 04/10", 100, d),
      lanc("CURSO INVENTADO 05/10", 100, d),
    ],
    venc,
  );
  assert.equal(r.itens.length, 1);
  assert.deepEqual(
    [r.itens[0].atual, r.itens[0].restantes, r.itens[0].falta],
    [5, 5, 500],
  );
  assert.equal(r.totalMes, 300);
  assert.deepEqual(
    r.curva.slice(0, 2).map((c) => c.valor),
    [300, 100],
  );
});

test("duas compras iguais no mesmo dia continuam sendo duas", () => {
  const d = dia(10, 11);
  const r = calcularParcelas(
    [lanc("LOJA FICTICIA 01/02", 30, d), lanc("LOJA FICTICIA 01/02", 30, d)],
    venc,
  );
  assert.equal(r.itens.length, 2);
  assert.equal(r.totalFalta, 60);
});

test("centavos: as parcelas que faltam valem a parcela seguinte que a fatura lista", () => {
  const d = dia(2, 12);
  const r = calcularParcelas(
    [
      lanc("VIAGEM FICTICIA 01/06", 807.86, d),
      lanc("VIAGEM FICTICIA 02/06", 807.81, d, { secao: "proximas" }),
      lanc("SEM PROXIMA 01/03", 10.01, dia(3, 12)),
    ],
    venc,
  );
  const v = r.itens.find((i) => i.loja === "VIAGEM FICTICIA");
  assert.equal(v.valor, 807.86); // o que veio nesta fatura
  assert.equal(v.falta, 4039.05); // 5 × 807,81
  assert.equal(r.totalFalta, 4059.07); // 5 × 807,81 + 2 × 10,01
  assert.equal(r.curva[0].valor, 817.87);
  assert.equal(r.curva[1].valor, 817.82);
});

test("item de valor zero não é cobrança estranha", () => {
  const d = dia(5, 11);
  const c = (descricao, valor, categoria = "Outros") => ({
    descricao,
    valor,
    categoria,
    tipo: "compra",
    secao: "atual",
    parcela: null,
    data: d,
  });
  const r = A.acharEstranhas([
    c("ANUIDADE DIFERENCIADA", 0, "Tarifas e juros"),
    c("LOJA ZERO", 0),
    c("LOJA ZERO", 0),
  ]);
  assert.equal(r.tarifas.length + r.repetidas.length, 0);
});

test("onde cortar: o 'gastar 20% menos' não conta parcela já contratada", () => {
  const d = dia(5, 11);
  const c = (descricao, valor, categoria) => ({
    descricao,
    valor,
    categoria,
    tipo: "compra",
    secao: "atual",
    data: d,
    parcela: extrairParcela(descricao),
  });
  const compras = [
    c("TV FICTICIA 03/10", 2000, "Compras"),
    c("IFOOD *X", 300, "Alimentação"),
    c("LOJA Y", 100, "Compras"),
  ];
  const assinaturas = C.acharAssinaturas(compras);
  const estranhas = A.acharEstranhas(compras);
  const categorias = A.somarCategorias(compras);
  const semParcela = A.somarCategorias(compras.filter((t) => !t.parcela));
  const [o] = A.ondeCortar({ assinaturas, estranhas, categorias, semParcela });
  assert.match(o.titulo, /Alimentação/);
  assert.equal(o.porAno, 720);
});
