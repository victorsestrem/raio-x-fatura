// Correções guardadas no navegador: só entra objeto simples com categoria conhecida.
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../src/categorias.js");

const armazemCom = (texto) => ({ getItem: () => texto, setItem() {} });

test("lê correção válida", () => {
  const c = C.lerCorrecoes(armazemCom(JSON.stringify({ "LOJA FICTICIA": "Mercado" })));
  assert.equal(Object.getPrototypeOf(c), null);
  assert.equal(c["LOJA FICTICIA"], "Mercado");
});

test("JSON estragado é ignorado sem erro", () => {
  for (const texto of ["[]", "\"x\"", "42", "null", "{quebrado", '["Mercado"]']) {
    assert.deepEqual(Object.keys(C.lerCorrecoes(armazemCom(texto))), [], texto);
  }
  assert.deepEqual(Object.keys(C.lerCorrecoes(null)), []);
  assert.deepEqual(Object.keys(C.lerCorrecoes({ getItem() { throw new Error("bloqueado"); } })), []);
});

test("valor desconhecido e __proto__ ficam de fora", () => {
  const texto = '{"__proto__":{"X":"Mercado"},"A":"Inventada","B":7,"C":"Saúde"}';
  const c = C.lerCorrecoes(armazemCom(texto));
  assert.deepEqual(Object.keys(c), ["C"]);
  assert.equal(({}).X, undefined);
});

test("categorizar não herda do protótipo", () => {
  const c = C.lerCorrecoes(armazemCom("{}"));
  const [t] = C.categorizar([{ descricao: "CONSTRUCTOR", tipo: "compra" }], c);
  assert.equal(t.categoria, "Outros");
  const [t2] = C.categorizar([{ descricao: "TOSTRING", tipo: "compra" }]);
  assert.equal(t2.categoria, "Outros");
});

test("salvar e ler de novo mantém a correção", () => {
  let guardado = null;
  const armazem = { getItem: () => guardado, setItem: (_, v) => { guardado = v; } };
  C.salvarCorrecao(armazem, C.lerCorrecoes(armazem), "LOJA FICTICIA", "Pets");
  assert.equal(C.lerCorrecoes(armazem)["LOJA FICTICIA"], "Pets");
});

test("apagar remove a chave guardada", () => {
  const guardado = new Map();
  const armazem = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v), removeItem: (k) => guardado.delete(k) };
  C.salvarCorrecao(armazem, C.lerCorrecoes(armazem), "LOJA FICTICIA", "Pets");
  assert.deepEqual(Object.keys(C.apagarCorrecoes(armazem)), []);
  assert.equal(guardado.size, 0);
  assert.deepEqual(Object.keys(C.lerCorrecoes(armazem)), []);
  assert.deepEqual(Object.keys(C.apagarCorrecoes(null)), []);
});
