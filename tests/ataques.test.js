// PDFs montados para travar a página (laudo de QA de 15/12/2026). O PDF de ataque é gerado aqui
// mesmo, em memória: nada de PDF grande no repositório.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const zlib = require("node:zlib");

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
const { LINHA_MAX, LANCAMENTOS_MAX } = require("../src/bancos.js");

// PDF de uma página: cada linha é uma lista de pedaços de texto na mesma altura. Conteúdo comprimido,
// como no ataque do laudo (7,6 KB de arquivo para milhões de caracteres de texto).
function pdfDeAtaque(linhas) {
  let conteudo = "BT /F1 9 Tf\n";
  linhas.forEach((pedacos, i) => {
    const y = 790 - i * 20;
    conteudo += `1 0 0 1 40 ${y} Tm\n`;
    // passo minúsculo: tudo cabe na largura da página (o pdf.js ignora texto fora dela); o mesmo
    // comando repetido comprime muito
    for (const s of pedacos) conteudo += `(${s}) Tj 0.01 0 Td\n`;
  });
  const stream = zlib.deflateSync(Buffer.from(conteudo + "ET", "latin1"));
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    null,
  ];
  const partes = [Buffer.from("%PDF-1.4\n")];
  const offsets = [];
  let tam = partes[0].length;
  objetos.forEach((o, i) => {
    offsets.push(tam);
    const corpo = o === null
      ? Buffer.concat([Buffer.from(`<< /Length ${stream.length} /Filter /FlateDecode >>\nstream\n`), stream, Buffer.from("\nendstream")])
      : Buffer.from(o);
    const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), corpo, Buffer.from("\nendobj\n")]);
    partes.push(b);
    tam += b.length;
  });
  let xref = `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) xref += `${String(o).padStart(10, "0")} 00000 n \n`;
  xref += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${tam}\n%%EOF\n`;
  partes.push(Buffer.from(xref));
  return new Uint8Array(Buffer.concat(partes));
}

async function lerEAnalisar(bytes) {
  const inicio = performance.now();
  const { linhas } = await globalThis.RaioX.leitorPdf.lerPDF(bytes, async () => null);
  const antesDaAnalise = performance.now();
  const r = analisar(linhas);
  const fim = performance.now();
  return { r, linhas, total: fim - inicio, analise: fim - antesDaAnalise };
}

test("QA-024: PDF com linhas de \"dd/mm\" repetido termina dentro do corte de 8 s", async () => {
  // 4 linhas com 16 mil "01/01" cada: no código antigo, só a análise levava dezenas de segundos.
  const repetido = Array(16000).fill("01/01 ");
  const bytes = pdfDeAtaque([["Itau Unibanco"], repetido, repetido, repetido, repetido]);
  assert.ok(bytes.length < 20000, `PDF pequeno, como o do laudo (${bytes.length} bytes)`);
  const { r, linhas, total, analise } = await lerEAnalisar(bytes);
  assert.ok(linhas.some((l) => l.texto.length > LINHA_MAX), `o pdf.js entregou as linhas enormes (${linhas.map((l) => l.texto.length)})`);
  assert.equal(r.banco, "itau");
  assert.equal(r.transacoes.length, 0);
  assert.ok(r.avisos.some((a) => /linha\(s\) longa\(s\) demais/.test(a)));
  assert.ok(analise < 100, `análise em ${analise.toFixed(0)} ms`);
  assert.ok(total < globalThis.RaioX.leitorPdf.LIMITE_MS, `leitura inteira em ${total.toFixed(0)} ms`);
});

test("QA-024: linhas logo abaixo do teto também são rápidas (busca do ddmm e do Inter lineares)", () => {
  const t0 = performance.now();
  const ddmm = analisar([{ texto: "Itau Unibanco" }, ...Array(2000).fill({ texto: "01/01 ".repeat(166) })]);
  const t1 = performance.now();
  const inter = analisar(Array(2000).fill({ texto: "INTER ".repeat(166) }));
  const t2 = performance.now();
  assert.equal(ddmm.transacoes.length, 0);
  assert.equal(inter.banco, "generico");
  assert.ok(t1 - t0 < 1500, `ddmm em ${(t1 - t0).toFixed(0)} ms`);
  assert.ok(t2 - t1 < 1500, `Inter em ${(t2 - t1).toFixed(0)} ms`);
});

test("QA-024: \"Inter\" e \"cartão\" ainda reconhecem o Inter", () => {
  assert.equal(analisar([{ texto: "Inter" }, { texto: "Fatura do cartão" }]).banco, "inter");
  assert.equal(analisar([{ texto: "Cartão" }, { texto: "Inter" }]).banco, "generico");
});

test("QA-029: dezenas de milhares de lançamentos param com aviso claro, sem estourar a pilha", () => {
  const linhas = [];
  for (let i = 0; i < 130000; i++) linhas.push({ texto: `01/12 LOJA ${i} 1,00` });
  assert.throws(() => analisar(linhas, {}, "bradesco"), (e) => e.name === "LimiteExcedido" && e.message.includes(String(LANCAMENTOS_MAX)));
});

test("QA-029: sem vencimento, a referência sai do laço (sem Math.max(...lista))", () => {
  const linhas = [];
  for (let i = 0; i < LANCAMENTOS_MAX; i++) linhas.push({ texto: `${String((i % 28) + 1).padStart(2, "0")}/${String((i % 12) + 1).padStart(2, "0")} LOJA ${i} 1,00` });
  const r = analisar(linhas, {}, "bradesco", new Date(2026, 11, 15));
  assert.equal(r.transacoes.length, LANCAMENTOS_MAX);
  assert.ok(r.avisos.some((a) => /vencimento/.test(a)));
  const fonte = fs.readFileSync(path.join(raiz, "src/analise.js"), "utf8");
  assert.doesNotMatch(fonte, /Math\.max\(\.\.\./);
});
