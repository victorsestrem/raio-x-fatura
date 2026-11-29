// Gera layouts/todas.html: um arquivo só, sem nada externo, com as 7 variações em abas.
// Uso: node layouts/gerar-todas.mjs   (rodar de novo sempre que mexer numa variação)
// Cada variação vira um <iframe srcdoc> com base.css, dados-exemplo.js e tema.js embutidos.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pasta = dirname(fileURLToPath(import.meta.url));
const ler = (n) => readFileSync(join(pasta, n), "utf8");
const base = ler("base.css");
const dados = ler("dados-exemplo.js");
const tema = ler("tema.js");

const VARIACOES = [
  ["variacao-1.html", "Painel em cartões", "Quatro números grandes no topo e um cartão por assunto, tudo à vista de uma vez."],
  ["variacao-2.html", "Relatório", "Uma frase-manchete com os números e capítulos numerados, para ler de cima a baixo."],
  ["variacao-3.html", "Linha do tempo", "As parcelas na frente, mês a mês até acabarem; o resto fica em abas logo abaixo."],
  ["variacao-4-3d.html", "Elementos 3D", "A fatura em camadas por categoria, parcelas em barras 3D e cartões que inclinam."],
  ["variacao-5.html", "Faixa escura no topo", "O topo escuro do HQ com o resumo em números grandes; o resto da página em branco."],
  ["variacao-6.html", "Barra lateral escura", "Página branca com a coluna escura de navegação, como a do HQ."],
  ["variacao-7.html", "Blocos azuis", "O total e o \"onde cortar\" em azul cheio, os números grandes em cartões escuros."],
];

// Dentro do arquivo único: sem o aviso de mockup (o link "ver as 7" não existe aqui) e sem o
// botão de tema de cada variação — quem manda é o botão de cima.
const AJUSTE = "<style>.mockup-aviso{display:none!important}[data-alterna-tema]{display:none!important}</style>";

function embutir(arquivo) {
  let h = ler(arquivo);
  const troca = (de, para) => {
    if (!h.includes(de)) throw new Error(`${arquivo}: não achei ${de}`);
    h = h.replace(de, () => para);
  };
  troca('<link rel="stylesheet" href="base.css">', `<style>\n${base}\n</style>${AJUSTE}`);
  troca('<script src="tema.js"></script>', `<script>\n${tema}\n</script>`);
  troca('<script src="dados-exemplo.js"></script>', `<script>\n${dados}\n</script>`);
  if (/(?:src|href)="(?!#|data:|index\.html)[^"]+"/.test(h)) throw new Error(`${arquivo}: sobrou referência externa`);
  return h;
}

const lista = VARIACOES.map(([arq, nome, linha], i) => ({ n: i + 1, nome, linha, html: embutir(arq) }));
// JSON dentro de <script>: "<" vira < para nenhum "</script>" fechar o bloco antes da hora.
const json = JSON.stringify(lista).replace(/</g, "\\u003c");

const pagina = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- Arquivo só para escolher o layout: libera script e estilo embutidos. A página real continua estrita. -->
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'">
  <title>Raio-X · As 7 variações</title>
  <link rel="icon" href="data:,">
  <style>
${base}
    html, body { height: 100%; }
    body { display: flex; flex-direction: column; overflow: hidden; }
    .barra { flex: none; border-bottom: 1px solid var(--linha); padding: 12px 16px 10px; background: var(--fundo); }
    .linha1 { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .linha1 h1 { font-size: 15px; letter-spacing: -0.01em; }
    .abas { display: flex; gap: 6px; margin-top: 10px; overflow-x: auto; scrollbar-width: none; }
    .abas button { flex: none; display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 12px; border-radius: 10px;
      border: 1px solid var(--linha); background: var(--cartao); color: var(--suave); font: 500 12.5px var(--sans); cursor: pointer; }
    .abas button .n { font: 600 12px var(--mono); color: var(--fraca); }
    .abas button[aria-selected="true"] { background: var(--azul); border-color: var(--azul); color: #fff; }
    .abas button[aria-selected="true"] .n { color: #fff; }
    .qual { margin-top: 8px; font-size: 13px; color: var(--suave); }
    .qual b { color: var(--tinta); font-weight: 600; }
    iframe { flex: 1; width: 100%; border: 0; background: var(--fundo); }
    @media (max-width: 640px) {
      .abas button { padding: 0 11px; }
      .abas button .nome { display: none; }
      .abas { display: grid; grid-template-columns: repeat(7, 1fr); }
      .abas button { justify-content: center; padding: 0; }
    }
  </style>
  <script>
${tema}
  </script>
</head>
<body>
  <header class="barra">
    <div class="linha1">
      <h1>Raio-X da Fatura · escolha um layout</h1>
      <button class="botao sec peq botao-tema" type="button" data-alterna-tema>Escuro</button>
    </div>
    <nav class="abas" role="tablist" aria-label="Variações" id="abas"></nav>
    <p class="qual" id="qual" aria-live="polite"></p>
  </header>
  <iframe id="quadro" title="Variação escolhida"></iframe>
  <script type="application/json" id="variacoes">${json}</script>
  <script>
    (function () {
      "use strict";
      const V = JSON.parse(document.getElementById("variacoes").textContent);
      const abas = document.getElementById("abas");
      const quadro = document.getElementById("quadro");
      const qual = document.getElementById("qual");
      const temaAtual = () => document.documentElement.getAttribute("data-tema") ||
        (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
      const botoes = V.map((v) => {
        const b = document.createElement("button");
        b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-label", v.n + " · " + v.nome);
        const n = document.createElement("span"); n.className = "n"; n.textContent = String(v.n);
        const nome = document.createElement("span"); nome.className = "nome"; nome.textContent = v.nome;
        b.append(n, nome);
        b.addEventListener("click", () => abrir(v.n));
        abas.appendChild(b);
        return b;
      });
      function abrir(n) {
        const v = V.find((x) => x.n === n) || V[0];
        botoes.forEach((b, i) => b.setAttribute("aria-selected", String(i === v.n - 1)));
        qual.textContent = "";
        const t = document.createElement("b"); t.textContent = v.n + " · " + v.nome + ". ";
        qual.append(t, v.linha);
        // O tema já entra no <html> da variação, para não piscar.
        quadro.srcdoc = v.html.replace('<html lang="pt-BR">', '<html lang="pt-BR" data-tema="' + temaAtual() + '">');
        try { history.replaceState(null, "", "#" + v.n); } catch (_) { /* file:// pode recusar: segue sem lembrar a aba */ }
      }
      // O botão de cima vale para todas: avisa a variação aberta.
      document.addEventListener("tema-mudou", (ev) => {
        if (quadro.contentWindow) quadro.contentWindow.postMessage({ raioxTema: ev.detail }, "*");
      });
      abrir(Number(location.hash.slice(1)) || 1);
    })();
  </script>
</body>
</html>
`;
writeFileSync(join(pasta, "todas.html"), pagina);
console.log(`todas.html: ${lista.length} variações, ${Math.round(pagina.length / 1024)} KB`);
