// Ponta a ponta: o pdf.js copiado em vendor/ lê os PDFs fictícios de exemplos/ e a análise sai certa.
// Os números esperados vêm do que ferramentas/gerar-exemplos.mjs escreve em cada fatura.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const [logOriginal, warnOriginal] = [console.log, console.warn];
console.log = console.warn = () => {}; // o pdf.js avisa que está no Node; aqui não interessa
vm.runInThisContext(fs.readFileSync(path.join(raiz, "vendor/pdfjs/pdf.worker.min.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(raiz, "vendor/pdfjs/pdf.min.js"), "utf8"));
console.log = logOriginal;
console.warn = warnOriginal;
globalThis.RaioX = { linhas: require("../src/linhas.js") };
require("../src/leitor-pdf.js");
const { analisar } = require("../src/analise.js");

// Lê pelo mesmo leitor da página (opções e tetos de verdade). senhas: o que a pessoa digitaria, em ordem.
const pedidos = [];
async function ler(nome, senhas = []) {
  const bytes = new Uint8Array(fs.readFileSync(path.join(raiz, "exemplos", nome)));
  const pedirSenha = async (errou) => { pedidos.push(errou); return senhas.shift() ?? null; };
  return analisar((await globalThis.RaioX.leitorPdf.lerPDF(bytes, pedirSenha)).linhas);
}

test("Nubank fictício", async () => {
  const r = await ler("fatura-ficticia-nubank.pdf");
  assert.equal(r.banco, "nubank");
  assert.deepEqual(r.vencimento, { dia: 12, mes: 12, ano: 2026 });
  assert.equal(r.parcelas.itens.length, 4);
  assert.equal(r.parcelas.totalFalta, 3829.5);
  assert.equal(r.assinaturas.lista.length, 5);
  assert.equal(r.estranhas.repetidas.length, 1);
  assert.equal(r.totalCompras, 2197.27);
});

test("Inter fictício com senha 123456; sem senha pede senha", async () => {
  pedidos.length = 0;
  // desistiu: a leitura termina como cancelada (no navegador, com worker, ela ficava presa)
  await assert.rejects(ler("fatura-ficticia-inter-senha-123456.pdf"), (e) => e.name === "LeituraCancelada");
  await assert.rejects(ler("fatura-ficticia-inter-senha-123456.pdf", ["000000"]), (e) => e.name === "LeituraCancelada"); // errou e desistiu
  assert.deepEqual(pedidos, [false, false, true]);
  const r = await ler("fatura-ficticia-inter-senha-123456.pdf", ["123456"]);
  assert.equal(r.banco, "inter");
  assert.equal(r.parcelas.itens.length, 2);
  assert.equal(r.proximas, 1);
  assert.equal(r.totalCompras, 1214.02);
});

test("Itaú fictício em duas colunas", async () => {
  const r = await ler("fatura-ficticia-itau.pdf");
  assert.equal(r.banco, "itau");
  assert.equal(r.transacoes.filter((t) => t.secao === "atual").length, 10);
  assert.equal(r.parcelas.itens.length, 2);
  assert.equal(r.proximas, 1);
});

test("Bradesco fictício", async () => {
  const r = await ler("fatura-ficticia-bradesco.pdf");
  assert.equal(r.banco, "bradesco");
  assert.equal(r.transacoes.length, 6);
  assert.equal(r.parcelas.totalFalta, 600);
});

// QA-028: o que o exemplo promete bate com o que a página calcula.
const U = require("../src/util.js");
async function linhasDe(nome) {
  const bytes = new Uint8Array(fs.readFileSync(path.join(raiz, "exemplos", nome)));
  return (await globalThis.RaioX.leitorPdf.lerPDF(bytes, async () => null)).linhas;
}
const valorDaLinha = (linhas, rotulo) => U.valorBR(linhas.find((l) => l.texto.startsWith(rotulo)).texto);

test("QA-028: os totais impressos no PDF do Itaú batem com a soma dos lançamentos", async () => {
  const linhas = await linhasDe("fatura-ficticia-itau.pdf");
  const r = analisar(linhas);
  const daFatura = r.transacoes.filter((t) => t.secao === "atual" && t.tipo !== "pagamento");
  assert.equal(valorDaLinha(linhas, "Total desta fatura"), U.centavos(daFatura.reduce((s, t) => s + t.valor, 0)));
  assert.equal(valorDaLinha(linhas, "Total para próximas faturas"), r.parcelas.totalFalta);
});

test("QA-028: o painel de exemplo da primeira tela mostra o \"Dá para cortar\" da fatura de exemplo", async () => {
  const r = analisar(await linhasDe("fatura-ficticia-nubank.pdf"));
  const porAno = U.centavos(r.cortar.reduce((s, o) => s + o.porAno, 0));
  const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  const painel = html.match(/Dá para cortar<\/p>\s*<p class="painel-v azul">([^<]+)</)[1];
  assert.equal(painel, U.dinheiro(porAno).replace(/\s/g, " "));
  assert.match(fs.readFileSync(path.join(raiz, "ferramentas/capa/capa.html"), "utf8"), new RegExp(painel.replace(/[$.]/g, "\\$&")));
});
