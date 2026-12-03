// Guarda: texto da fatura só entra na página por textContent. Nada em src/ monta HTML ou código
// a partir de texto (QA-012). Comentários são ignorados; o resto de cada linha é conferido.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const proibido = /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|\bFunction\s*\(/;
const src = join(__dirname, "..", "src");

test("src/ não usa innerHTML, outerHTML, insertAdjacentHTML, document.write, eval nem Function", () => {
  const achados = readdirSync(src, { recursive: true }).filter((f) => f.endsWith(".js")).flatMap((f) =>
    readFileSync(join(src, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, "")).split("\n")
      .map((linha, i) => [`src/${f}:${i + 1}`, linha.replace(/^\s*\/\/.*$/, "")])
      .filter(([, linha]) => proibido.test(linha)).map(([onde, linha]) => `${onde}: ${linha.trim()}`));
  assert.deepEqual(achados, []);
});
