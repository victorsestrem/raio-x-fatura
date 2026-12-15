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

// Troca a leitura do pdf.js por uma que só termina quando o teste manda (QA-027).
function leituraPresa() {
  const original = globalThis.RaioX.leitorPdf.lerPDF;
  const presa = {};
  globalThis.RaioX.leitorPdf.lerPDF = (bytes, pedirSenha, sinal) => {
    presa.sinal = sinal;
    presa.pedirSenha = pedirSenha;
    return new Promise((resolve) => { presa.terminar = resolve; });
  };
  presa.devolver = () => { globalThis.RaioX.leitorPdf.lerPDF = original; };
  return presa;
}
const esperar = () => new Promise((r) => setImmediate(r));

test("QA-027: \"Ler outra fatura\" no meio da leitura para a leitura, que não escreve mais na tela", async () => {
  const presa = leituraPresa();
  try {
    const lendo = escolher("%PDF-1.4 de mentira");
    await esperar();
    assert.equal(pegar("status").textContent, "Lendo o PDF…");
    await pegar("outra").disparar("click");
    assert.equal(presa.sinal.aborted, true);
    presa.terminar({ linhas: [], paginas: 1 }); // a leitura velha termina depois do clique
    await lendo;
    assert.equal(pegar("status").textContent, ""); // antes: "Não achei texto neste PDF…"
    assert.equal(pegar("resultado").hidden, true);
  } finally {
    presa.devolver();
  }
});

test("QA-027: \"Ler fatura\" no menu também para a leitura em andamento", async () => {
  const presa = leituraPresa();
  try {
    const lendo = escolher("%PDF-1.4 de mentira");
    await esperar();
    let impediu = false;
    await pegar("nav-ler").disparar("click", { preventDefault: () => { impediu = true; } });
    assert.equal(impediu, true);
    assert.equal(presa.sinal.aborted, true);
    presa.terminar({ linhas: [], paginas: 1 });
    await lendo;
    assert.equal(pegar("status").textContent, "");
    // sem nada lido nem lendo, o link volta a só levar à área de entrada
    impediu = false;
    await pegar("nav-ler").disparar("click", { preventDefault: () => { impediu = true; } });
    assert.equal(impediu, false);
  } finally {
    presa.devolver();
  }
});

test("QA-027: \"Ler outra fatura\" fecha o pedido de senha aberto", async () => {
  const presa = leituraPresa();
  try {
    const lendo = escolher("%PDF-1.4 de mentira");
    await esperar();
    const senha = presa.pedirSenha(false);
    assert.equal(pegar("form-senha").hidden, false);
    await pegar("outra").disparar("click");
    assert.equal(pegar("form-senha").hidden, true);
    assert.equal(await senha, null);
    presa.terminar({ linhas: [], paginas: 1 });
    await lendo;
  } finally {
    presa.devolver();
  }
});

test("QA-029: PDF com lançamentos demais mostra o motivo e não fica como lido", async () => {
  const original = globalThis.RaioX.leitorPdf.lerPDF;
  const linhas = [{ texto: "Bradesco" }];
  for (let i = 0; i < 6000; i++) linhas.push({ texto: `01/12 LOJA ${i} 1,00` });
  globalThis.RaioX.leitorPdf.lerPDF = async () => ({ linhas, paginas: 40 });
  try {
    await escolher("%PDF-1.4 de mentira");
    assert.match(pegar("status").textContent, /mais de 5000 lançamentos/);
    assert.equal(pegar("resultado").hidden, true);
    let impediu = false;
    await pegar("nav-ler").disparar("click", { preventDefault: () => { impediu = true; } });
    assert.equal(impediu, false); // nada ficou "lido"
  } finally {
    globalThis.RaioX.leitorPdf.lerPDF = original;
  }
});
