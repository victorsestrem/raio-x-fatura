// Teto do PDF: tamanho e número de páginas, com um pdf.js simulado (nenhum arquivo grande no repo).
const test = require("node:test");
const assert = require("node:assert/strict");

globalThis.RaioX = { linhas: require("../src/linhas.js") };
require("../src/leitor-pdf.js");
const { lerPDF, LIMITE_BYTES, LIMITE_PAGINAS, LIMITE_MS } = globalThis.RaioX.leitorPdf;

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
