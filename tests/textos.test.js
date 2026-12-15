// Promessas da página e da documentação que dá para conferir pelo próprio texto (laudo de 15/12/2026).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const ler = (nome) => fs.readFileSync(path.join(raiz, nome), "utf8");
const FRASE = "A página só conversa com o próprio site: sua fatura não é enviada para lugar nenhum.";

test("QA-026: a primeira tela e o README dizem a frase verdadeira, sem \"sem servidor\"", () => {
  const html = ler("index.html");
  assert.ok(html.includes(FRASE));
  assert.doesNotMatch(html, /sem servidor/i);
  assert.ok(ler("README.md").replace(/\s+/g, " ").includes(FRASE));
  assert.doesNotMatch(ler("README.md"), /Nenhuma requisição sai/);
  const en = ler("README.en.md").replace(/\s+/g, " ");
  assert.ok(en.includes("The page only talks to its own site: your bill is not sent anywhere."));
  assert.doesNotMatch(en, /no sign-up, no server|No request goes out/);
  // o teste da aba Rede avisa do worker do pdf.js, que o site busca a cada PDF
  assert.match(ler("README.md"), /pdf\.worker\.min\.js/);
  assert.match(ler("README.en.md"), /pdf\.worker\.min\.js/);
});

test("QA-031: SECURITY.md diz como avisar em particular, e o CONTRIBUTING aponta para ele", () => {
  const s = ler("SECURITY.md");
  assert.match(s, /Report a vulnerability/);
  assert.match(s, /## English summary/);
  assert.match(ler("CONTRIBUTING.md"), /\(SECURITY\.md\)/);
});

test("QA-032: os scripts não seguram o desenho da página (defer), na mesma ordem", () => {
  const html = ler("index.html");
  const scripts = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 10);
  for (const s of scripts) assert.match(s, /\sdefer\b/, s);
  const ordem = scripts.map((s) => s.match(/src="([^"]+)"/)[1]);
  assert.ok(ordem.indexOf("vendor/pdfjs/pdf.min.js") < ordem.indexOf("src/leitor-pdf.js"));
  assert.equal(ordem.at(-1), "src/app.js");
});

test("QA-030: o robots.txt explica por que não vale num site de projeto", () => {
  assert.match(ler("robots.txt"), /^# Aviso \(QA-030/);
});

test("a regra de segurança da página (CSP) continua a mesma", () => {
  assert.ok(ler("index.html").includes(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; worker-src 'self'; form-action 'none'; base-uri 'none'">`));
});
