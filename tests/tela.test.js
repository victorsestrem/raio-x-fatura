// A tela (src/app.js) com um DOM falso mínimo: só o que a leitura de um arquivo toca.
// Sem dependência: cada elemento é um objeto simples, criado na primeira vez que o app pede pelo id.
const test = require("node:test");
const assert = require("node:assert/strict");

function elementoFalso(id) {
  const ouvintes = {};
  return {
    id, value: "", hidden: false, textContent: "", open: false, firstChild: null, dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener: (nome, fn) => { (ouvintes[nome] ||= []).push(fn); },
    disparar: (nome, ev) => Promise.all((ouvintes[nome] || []).map((fn) => fn(ev))),
    getAttribute: () => "", setAttribute() {}, removeChild() {}, append() {}, appendChild() {},
    focus() {}, click() {}, scrollIntoView() {},
  };
}
const elementos = new Map();
const pegar = (id) => elementos.get(id) || elementos.set(id, elementoFalso(id)).get(id);
globalThis.document = {
  getElementById: pegar,
  querySelector: (sel) => pegar(sel),
  querySelectorAll: () => [],
  createElement: (tag) => elementoFalso(tag),
};
globalThis.window = { addEventListener() {}, scrollTo() {} };
Object.defineProperty(globalThis, "localStorage", { value: null, configurable: true });
globalThis.RaioX = {
  util: require("../src/util.js"),
  linhas: require("../src/linhas.js"),
  categorias: require("../src/categorias.js"),
  parcelas: require("../src/parcelas.js"),
  analise: require("../src/analise.js"),
};
require("../src/leitor-pdf.js");
require("../src/app.js");

// Escolhe um arquivo pelo campo, como a pessoa faria, e espera a leitura terminar.
async function escolher(conteudo) {
  const bytes = new TextEncoder().encode(conteudo);
  const campo = pegar("arquivo");
  campo.value = "C:\\fakepath\\arquivo.pdf";
  await campo.disparar("change", { target: { files: [{ size: bytes.length, arrayBuffer: async () => bytes.buffer }] } });
}

test("arquivo que não é PDF: avisa e limpa o campo, para o mesmo arquivo poder ser escolhido de novo", async () => {
  await escolher("isto não é um PDF");
  assert.match(pegar("status").textContent, /não parece um PDF/);
  assert.equal(pegar("arquivo").value, "");
});

test("sem a fatura na tela, o .app fica no estado vazio (o CSS muda o layout por ele)", async () => {
  await escolher("outro texto");
  assert.equal(pegar(".app").dataset.estado, "vazio");
  assert.equal(pegar("resultado").hidden, true);
});
