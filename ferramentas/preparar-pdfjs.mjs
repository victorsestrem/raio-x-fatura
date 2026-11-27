// Converte o pdf.js (módulo ES) em script clássico, uma vez, para a página abrir em file://.
// Uso: node ferramentas/preparar-pdfjs.mjs <pasta package/build do pdfjs-dist>
// Baixe antes: npm pack pdfjs-dist@6.5.438 (shasum e7f8986ec4ea04057b5d9d2f0e5b63ea94d2303f)
// e extraia o .tgz. Quem usa a página não roda nada disto: o resultado fica em vendor/pdfjs/.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const origem = process.argv[2];
if (!origem) {
  console.error("uso: node ferramentas/preparar-pdfjs.mjs <pdfjs-dist/build>");
  process.exit(1);
}
const destino = join(dirname(fileURLToPath(import.meta.url)), "..", "vendor", "pdfjs");
mkdirSync(destino, { recursive: true });

// O último "export{...}" vira um objeto; "a as b" vira b:a.
function exportParaObjeto(codigo) {
  const i = codigo.lastIndexOf("export{");
  if (i < 0) throw new Error("export{ não encontrado");
  const fim = codigo.indexOf("}", i);
  const lista = codigo.slice(i + 7, fim).split(",").map((p) => p.trim()).filter(Boolean);
  const pares = lista.map((p) => {
    const [local, nome] = p.split(/\s+as\s+/);
    return `${JSON.stringify(nome || local)}:${local}`;
  });
  return { antes: codigo.slice(0, i), objeto: `{${pares.join(",")}}`, depois: codigo.slice(fim + 2) };
}

function converter(arquivo, nomeGlobal) {
  let codigo = readFileSync(join(origem, arquivo), "utf8");
  if (/^\s*import\s/m.test(codigo)) throw new Error(`${arquivo}: import estático, não dá para converter`);
  // import.meta.url só aparece em caminhos de Node e de decodificadores WASM de imagem.
  codigo = codigo.replaceAll("import.meta.url", "(globalThis.location?globalThis.location.href:\"\")");
  const { antes, objeto, depois } = exportParaObjeto(codigo);
  const atribuicao = nomeGlobal ? `globalThis.${nomeGlobal}=${objeto};` : "";
  return `/* pdf.js 6.5.438 (Apache-2.0), convertido em script clássico por ferramentas/preparar-pdfjs.mjs */\n` +
    `(function(){"use strict";\n${antes}${atribuicao}${depois}\n})();\n`;
}

writeFileSync(join(destino, "pdf.min.js"), converter("pdf.min.mjs", "pdfjsLib"));
// O worker já faz globalThis.pdfjsWorker={WorkerMessageHandler}; só tiramos o export.
writeFileSync(join(destino, "pdf.worker.min.js"), converter("pdf.worker.min.mjs", null));
copyFileSync(join(origem, "..", "LICENSE"), join(destino, "LICENSE"));
console.log("pronto:", destino);
