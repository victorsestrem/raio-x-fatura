// Categorias, assinaturas, cobranças estranhas e onde cortar, com linhas fictícias.
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../src/categorias.js");
const A = require("../src/analise.js");

test("categorias por dicionário", () => {
  assert.equal(C.categoriaDe("IFOOD *RESTAURANTE X"), "Alimentação");
  assert.equal(C.categoriaDe("UBER *TRIP"), "Transporte");
  assert.equal(C.categoriaDe("MERCADOLIVRE*VENDEDOR"), "Compras");
  assert.equal(C.categoriaDe("SUPERMERCADO FICTICIO"), "Mercado");
  assert.equal(C.categoriaDe("DROGASIL 123"), "Saúde");
  assert.equal(C.categoriaDe("NETFLIX.COM"), "Assinaturas");
  assert.equal(C.categoriaDe("IOF COMPRA INTERNACIONAL"), "Tarifas e juros");
  assert.equal(C.categoriaDe("LOJA DE MOVEIS X"), "Casa e contas");
  assert.equal(C.categoriaDe("ELETRO FICTICIA"), "Compras");
  assert.equal(C.categoriaDe("PAG*JOSEMARIA"), null);
});

test("assinaturas com total por mês e por ano", () => {
  const t = (descricao, valor) => ({ descricao, valor, tipo: "compra", secao: "atual", parcela: null });
  const r = C.acharAssinaturas([t("NETFLIX.COM", 55.9), t("SPOTIFY", 21.9), t("APPLE.COM/BILL", 5.9),
    t("AMAZON PRIME BR", 19.9), t("GOOGLE ONE", 9.99), t("PADARIA", 10)]);
  assert.equal(r.lista.length, 5);
  assert.equal(r.mensal, 113.59);
  assert.equal(r.anual, 1363.08);
  assert.equal(r.lista[0].nome, "Netflix");
});

test("correção da pessoa vence o dicionário e fica guardada", () => {
  const armazem = new Map();
  const fake = { getItem: (k) => armazem.get(k) ?? null, setItem: (k, v) => armazem.set(k, v) };
  let cor = C.lerCorrecoes(fake);
  const chave = C.chaveLoja("PAG*JOSEMARIA 123");
  cor = C.salvarCorrecao(fake, cor, chave, "Alimentação");
  const [x] = C.categorizar([{ descricao: "PAG*JOSEMARIA 456", valor: 30, parcela: null }], C.lerCorrecoes(fake));
  assert.equal(x.categoria, "Alimentação");
  assert.equal(x.origemCategoria, "correcao");
  assert.equal(C.lerCorrecoes({ getItem() { throw new Error("bloqueado"); } }).constructor, undefined); // Object.create(null)
});

const d = { dia: 5, mes: 11, ano: 2026 };
const compra = (descricao, valor, categoria = "Outros", extra = {}) =>
  Object.assign({ descricao, valor, categoria, tipo: "compra", secao: "atual", parcela: null, data: d }, extra);

test("cobranças estranhas: repetidas no mesmo dia/valor e tarifas", () => {
  const r = A.acharEstranhas([
    compra("UBER *TRIP", 18.5), compra("UBER *TRIP", 18.5), compra("UBER *TRIP", 18.5),
    compra("UBER *TRIP", 22), // valor diferente: não é repetida
    compra("ANUIDADE DIFERENCIADA", 35, "Tarifas e juros"),
    compra("IOF COMPRA INTERNACIONAL", 3.2, "Tarifas e juros"),
    compra("LOJA - Parcela 2/3", 50, "Outros", { parcela: { loja: "LOJA", atual: 2, total: 3 } }),
    compra("LOJA - Parcela 2/3", 50, "Outros", { parcela: { loja: "LOJA", atual: 2, total: 3 } }),
  ]);
  assert.equal(r.repetidas.length, 1);
  assert.equal(r.repetidas[0].vezes, 3);
  assert.equal(r.repetidas[0].excesso, 37);
  assert.equal(r.tarifas.length, 2);
});

test("tarifa é a mesma nas estranhas e nas barras (QA-006)", () => {
  const transacoes = C.categorizar([compra("PORTO SEGURO AUTO", 180), compra("SEGURO CARTAO PROTEGIDO", 9.9)]);
  const estranhas = A.acharEstranhas(transacoes);
  assert.deepEqual(estranhas.tarifas.map((t) => t.descricao), ["SEGURO CARTAO PROTEGIDO"]);
  const barras = Object.fromEntries(A.somarCategorias(transacoes).lista.map((c) => [c.categoria, c.total]));
  assert.deepEqual(barras, { Outros: 180, "Tarifas e juros": 9.9 });
  const corrigidas = C.categorizar(transacoes, { [C.chaveLoja("SEGURO CARTAO PROTEGIDO")]: "Outros" });
  assert.equal(A.acharEstranhas(corrigidas).tarifas.length, 0); // a correção da pessoa vale nas estranhas
});

test("onde cortar: 3 maiores economias por ano", () => {
  const transacoes = [
    compra("NETFLIX.COM", 55.9, "Assinaturas"), compra("SPOTIFY", 21.9, "Assinaturas"),
    compra("IFOOD *X", 400, "Alimentação"), compra("ANUIDADE", 30, "Tarifas e juros"),
    compra("UBER", 20, "Transporte"), compra("UBER", 20, "Transporte"),
  ];
  const assinaturas = C.acharAssinaturas(transacoes);
  const estranhas = A.acharEstranhas(transacoes);
  const categorias = A.somarCategorias(transacoes);
  const r = A.ondeCortar({ assinaturas, estranhas, categorias });
  assert.equal(r.length, 3);
  assert.deepEqual(r.map((o) => o.porAno), [960, 933.6, 360]);
  assert.match(r[0].titulo, /Alimentação/);
  assert.match(r[1].titulo, /assinaturas/);
});

test("percentual categorizado pelo valor", () => {
  const r = A.somarCategorias([compra("A", 75, "Mercado"), compra("B", 25, "Outros")]);
  assert.equal(r.percentualCategorizado, 75);
  assert.equal(r.lista[0].categoria, "Mercado");
});
