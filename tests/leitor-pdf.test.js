// Teto do PDF: tamanho e número de páginas, com um pdf.js simulado (nenhum arquivo grande no repo).
const test = require("node:test");
const assert = require("node:assert/strict");

globalThis.RaioX = { linhas: require("../src/linhas.js") };
require("../src/leitor-pdf.js");
const { lerPDF, lerBytes, LIMITE_BYTES, LIMITE_PAGINAS, LIMITE_MS } = globalThis.RaioX.leitorPdf;

let abriu = false;
function simularPdfjs(numPages) {
  const lidas = [];
  abriu = false;
  globalThis.pdfjsLib = {
    PasswordResponses: { INCORRECT_PASSWORD: 2 },
    getDocument: () => {
      abriu = true;
      return {
        destroy() {},
        promise: Promise.resolve({
          numPages,
          getPage: async (p) => {
            lidas.push(p);
            return { streamTextContent: () => new ReadableStream({ start: (c) => c.close() }), cleanup() {} };
          },
        }),
      };
    },
  };
  return lidas;
}
// Só o .length importa para o teto: objeto falso em vez de 15 MB de verdade.
const bytesDe = (n) => ({ length: n });
const semSenha = async () => null;

test("recusa arquivo acima de 15 MB antes de abrir", async () => {
  simularPdfjs(1);
  await assert.rejects(lerPDF(bytesDe(LIMITE_BYTES + 1), semSenha),
    (e) => e.name === "LimiteExcedido" && /15 MB/.test(e.message));
  assert.equal(abriu, false);
});

test("aceita arquivo no limite de tamanho", async () => {
  simularPdfjs(2);
  const r = await lerPDF(bytesDe(LIMITE_BYTES), semSenha);
  assert.equal(r.paginas, 2);
});

test("recusa PDF com mais de 40 páginas sem ler nenhuma", async () => {
  const lidas = simularPdfjs(LIMITE_PAGINAS + 1);
  await assert.rejects(lerPDF(bytesDe(1000), semSenha),
    (e) => e.name === "LimiteExcedido" && /41 páginas/.test(e.message));
  assert.deepEqual(lidas, []);
});

test("aceita PDF com 40 páginas e lê todas", async () => {
  const lidas = simularPdfjs(LIMITE_PAGINAS);
  const r = await lerPDF(bytesDe(1000), semSenha);
  assert.equal(lidas.length, LIMITE_PAGINAS);
  assert.deepEqual(r.linhas, []);
});

test("cronômetro e leitura nova param a leitura e destroem a tarefa (QA-018, QA-003)", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let destruidas = 0;
  globalThis.pdfjsLib = {
    PasswordResponses: { INCORRECT_PASSWORD: 2 },
    getDocument: () => ({ destroy() { destruidas++; }, promise: new Promise(() => {}) }), // nunca termina
  };
  const lenta = lerPDF(bytesDe(1000), semSenha);
  await Promise.resolve();
  t.mock.timers.tick(LIMITE_MS);
  await assert.rejects(lenta, (e) => e.name === "LimiteExcedido" && /8 segundos/.test(e.message));
  const controle = new AbortController();
  const anterior = lerPDF(bytesDe(1000), semSenha, controle.signal);
  await Promise.resolve();
  controle.abort();
  await assert.rejects(anterior, /cancelada/);
  assert.ok(destruidas >= 2);
});

test("o corte cancela o texto que ainda chega do worker, para a memória ser solta (QA-022)", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelado = false, chegou;
  globalThis.pdfjsLib = {
    PasswordResponses: { INCORRECT_PASSWORD: 2 },
    getDocument: () => ({
      destroy() {},
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => ({
          cleanup() {},
          streamTextContent: () => new ReadableStream({
            start(c) { c.enqueue({ items: [{ str: "AB" }] }); chegou(); }, // e não fecha: PDF-bomba
            cancel() { cancelado = true; },
          }),
        }),
      }),
    }),
  };
  const comecou = new Promise((ok) => { chegou = ok; });
  const bomba = lerPDF(bytesDe(1000), semSenha);
  await comecou;
  t.mock.timers.tick(LIMITE_MS);
  await assert.rejects(bomba, (e) => e.name === "LimiteExcedido");
  assert.equal(cancelado, true);
});

test("arquivo acima de 15 MB é recusado antes de ser carregado na memória", async () => {
  let leu = false;
  const grande = { size: LIMITE_BYTES + 1, arrayBuffer: async () => { leu = true; return new ArrayBuffer(0); } };
  await assert.rejects(lerBytes(grande), (e) => e.name === "LimiteExcedido" && /15 MB/.test(e.message));
  assert.equal(leu, false);
  const pequeno = { size: 4, arrayBuffer: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer };
  assert.deepEqual([...(await lerBytes(pequeno))], [0x25, 0x50, 0x44, 0x46]);
});

test("cancelar o pedido de senha termina a leitura (não fica presa) e destrói a tarefa", async () => {
  let tarefa = null, destruida = false;
  globalThis.pdfjsLib = {
    PasswordResponses: { INCORRECT_PASSWORD: 2 },
    getDocument: () => (tarefa = { destroy() { destruida = true; }, promise: new Promise(() => {}) }), // espera a senha
  };
  const leitura = lerPDF(bytesDe(1000), semSenha);
  while (!tarefa || !tarefa.onPassword) await new Promise((ok) => setImmediate(ok));
  tarefa.onPassword(() => {}, 1); // o pdf.js pede a senha; a pessoa cancela (semSenha devolve null)
  const presa = new Promise((ok) => setTimeout(() => ok("presa"), 500));
  const fim = await Promise.race([leitura.then(() => "resolveu", (e) => e.name), presa]);
  assert.equal(fim, "LeituraCancelada");
  assert.equal(destruida, true);
});
