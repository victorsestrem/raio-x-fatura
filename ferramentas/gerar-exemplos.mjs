// Gera as faturas FICTÍCIAS de exemplos/ (nomes, lojas e valores inventados), sem biblioteca.
// Uso: node ferramentas/gerar-exemplos.mjs
// O layout imita o que a pesquisa descreve de cada banco (docs/PESQUISA.md, seção 2); não é cópia
// de fatura real. A do Inter sai com senha "123456" (RC4 40 bits, padrão PDF 1.3), para testar a tela.
import { createHash } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const pasta = join(dirname(fileURLToPath(import.meta.url)), "..", "exemplos");
mkdirSync(pasta, { recursive: true });

// ---------- PDF mínimo ----------
const md5 = (...partes) => createHash("md5").update(Buffer.concat(partes.map((p) => Buffer.from(p)))).digest();

function rc4(chave, dados) {
  const s = [...Array(256).keys()];
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + chave[i % chave.length]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
  }
  const saida = Buffer.alloc(dados.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < dados.length; k++) {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
    saida[k] = dados[k] ^ s[(s[i] + s[j]) & 255];
  }
  return saida;
}

const PAD = Buffer.from("28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A", "hex");
const preencher = (senha) => Buffer.concat([Buffer.from(senha, "latin1"), PAD]).subarray(0, 32);

// Texto em WinAnsi: acentos em latin1, "•" = 0x95.
function textoPDF(s) {
  const bytes = [];
  for (const ch of s) {
    let c = ch === "•" ? 0x95 : ch === "−" ? 0x2d : ch.codePointAt(0);
    if (c > 255) c = 0x3f;
    if (c === 0x28 || c === 0x29 || c === 0x5c) bytes.push(0x5c);
    bytes.push(c);
  }
  return Buffer.from(bytes);
}

// paginas: [[{ x, y, t, s? , b? }]] — s = tamanho, b = negrito
function gerarPDF(paginas, { senha } = {}) {
  const id = md5(JSON.stringify(paginas));
  let chave = null;
  let O = null;
  let U = null;
  const P = -4;
  if (senha !== undefined) {
    O = rc4(md5(preencher(senha)).subarray(0, 5), preencher(senha)); // dono = mesma senha
    const pBytes = Buffer.alloc(4);
    pBytes.writeInt32LE(P);
    chave = md5(preencher(senha), O, pBytes, id).subarray(0, 5);
    U = rc4(chave, PAD);
  }
  const cifrar = (num, dados) => {
    if (!chave) return dados;
    const k = md5(chave, Buffer.from([num & 255, (num >> 8) & 255, (num >> 16) & 255, 0, 0])).subarray(0, 10);
    return rc4(k, dados);
  };

  // 1 catálogo, 2 páginas, 3 fonte, 4 fonte negrito, depois página/conteúdo aos pares
  const objetos = [];
  const kids = paginas.map((_, i) => `${5 + i * 2} 0 R`).join(" ");
  objetos[1] = Buffer.from("<< /Type /Catalog /Pages 2 0 R >>");
  objetos[2] = Buffer.from(`<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`);
  objetos[3] = Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  objetos[4] = Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  paginas.forEach((itens, i) => {
    const np = 5 + i * 2;
    const nc = np + 1;
    const partes = [];
    for (const it of itens) {
      partes.push(Buffer.from(`BT /${it.b ? "F2" : "F1"} ${it.s || 9} Tf 1 0 0 1 ${it.x} ${it.y} Tm (`));
      partes.push(textoPDF(it.t));
      partes.push(Buffer.from(") Tj ET\n"));
    }
    const conteudo = cifrar(nc, Buffer.concat(partes));
    objetos[np] = Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${nc} 0 R >>`);
    objetos[nc] = Buffer.concat([Buffer.from(`<< /Length ${conteudo.length} >>\nstream\n`), conteudo, Buffer.from("\nendstream")]);
  });
  let numEncrypt = null;
  if (chave) {
    numEncrypt = objetos.length;
    objetos[numEncrypt] = Buffer.from(`<< /Filter /Standard /V 1 /R 2 /O <${O.toString("hex")}> /U <${U.toString("hex")}> /P ${P} >>`);
  }

  const partes = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  const offsets = [];
  let tam = partes[0].length;
  for (let n = 1; n < objetos.length; n++) {
    offsets[n] = tam;
    const b = Buffer.concat([Buffer.from(`${n} 0 obj\n`), objetos[n], Buffer.from("\nendobj\n")]);
    partes.push(b);
    tam += b.length;
  }
  let xref = `xref\n0 ${objetos.length}\n0000000000 65535 f \n`;
  for (let n = 1; n < objetos.length; n++) xref += `${String(offsets[n]).padStart(10, "0")} 00000 n \n`;
  const idHex = id.toString("hex");
  xref += `trailer\n<< /Size ${objetos.length} /Root 1 0 R${numEncrypt ? ` /Encrypt ${numEncrypt} 0 R` : ""} /ID [<${idHex}> <${idHex}>] >>\nstartxref\n${tam}\n%%EOF\n`;
  partes.push(Buffer.from(xref));
  return Buffer.concat(partes);
}

// ---------- faturas fictícias ----------
const br = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function colunas(linhas, yInicial, passo, desenhar) {
  const itens = [];
  linhas.forEach((l, i) => itens.push(...desenhar(l, yInicial - i * passo)));
  return itens;
}

// Nubank: "13 NOV •••• 0000 Loja R$ 23,50"; crédito "−R$"
function nubank() {
  const compras = [
    ["06 NOV", "Padaria Pão Quente Fictícia", 23.5],
    ["07 NOV", "Ifood *Restaurante Exemplo", 67.8],
    ["08 NOV", "Uber *Trip", 18.5],
    ["08 NOV", "Uber *Trip", 18.5],
    ["09 NOV", "Uber *Trip", 22.1],
    ["10 NOV", "Netflix.com", 55.9],
    ["10 NOV", "Spotify", 21.9],
    ["11 NOV", "Apple.com/bill", 5.9],
    ["12 NOV", "Supermercado Bom Preço Fictício", 412.35],
    ["13 NOV", "Drogaria Exemplo", 54.2],
    ["14 JUL", "Loja de Móveis Inventada - Parcela 5/10", 189.9],
    ["15 DEZ", "Celular Imaginário - Parcela 12/12", 250],
    ["16 JUN", "Curso Online Faz de Conta - Parcela 6/6", 97],
    ["17 SET", "Geladeira Fictícia - Parcela 3/12", 320],
    ["18 NOV", "Posto Estrela Fictício", 180],
    ["19 NOV", "IOF de compra internacional", 3.12],
    ["20 NOV", "Amazon Prime Canais", 19.9],
    ["21 NOV", "Pag*JoaoInventado", 45],
    ["22 NOV", "Petshop Patinhas", 89.9],
    ["23 NOV", "Smart Fit Unidade Exemplo", 119.9],
    ["24 NOV", "Lanchonete Sabor de Mentira", 32],
    ["25 NOV", "Mercadolivre*Vendedor Fictício", 149.9],
  ];
  const total = compras.reduce((s, c) => s + c[2], 0);
  const p1 = [
    { x: 40, y: 790, t: "Nu Pagamentos S.A. - Instituição de Pagamento", s: 8 },
    { x: 40, y: 760, t: "FATURA 05 DEZ 2026", s: 14, b: 1 },
    { x: 40, y: 735, t: "MARIA EXEMPLO DA SILVA (pessoa fictícia)", s: 10 },
    { x: 40, y: 700, t: "Data de vencimento: 12 DEZ 2026", s: 10 },
    { x: 40, y: 685, t: "Período vigente: 05 NOV a 05 DEZ", s: 10 },
    { x: 40, y: 660, t: "Total a pagar", s: 12, b: 1 },
    { x: 200, y: 660, t: `R$ ${br(total)}`, s: 12, b: 1 },
    { x: 40, y: 620, t: "EXEMPLO FICTÍCIO - gerado para teste do Raio-X da Fatura. Nada aqui é real.", s: 8 },
  ];
  const p2 = [
    { x: 40, y: 790, t: "TRANSAÇÕES DE 05 NOV A 05 DEZ", s: 11, b: 1 },
    { x: 40, y: 770, t: "16 NOV", s: 9 }, { x: 140, y: 770, t: "Pagamento em 16 NOV", s: 9 }, { x: 480, y: 770, t: `−R$ ${br(1800)}`, s: 9 },
    ...colunas(compras, 752, 18, ([d, desc, v], y) => [
      { x: 40, y, t: d }, { x: 85, y, t: "•••• 0000" }, { x: 140, y, t: desc }, { x: 480, y, t: `R$ ${br(v)}` },
    ]),
  ];
  return [p1, p2];
}

// Inter: "12 de nov. 2026 | Loja (Parcela 08 de 10) | - R$ 57,04"; com senha 123456
function inter() {
  const linhas = [
    ["02 de nov. 2026", "MOVEIS EXEMPLO LTDA (Parcela 08 de 10)", "-", 57.04],
    ["03 de nov. 2026", "RESTAURANTE FICTICIO", "-", 88.4],
    ["04 de nov. 2026", "SPOTIFY", "-", 21.9],
    ["05 de nov. 2026", "DISNEY PLUS", "-", 33.9],
    ["06 de nov. 2026", "ATACADAO EXEMPLO", "-", 356.78],
    ["07 de nov. 2026", "NOTEBOOK INVENTADO (Parcela 02 de 10)", "-", 410],
    ["08 de nov. 2026", "PAGAMENTO ON LINE", "+", 900],
    ["09 de nov. 2026", "ANUIDADE DIFERENCIADA", "-", 32],
    ["10 de nov. 2026", "POSTO FICTICIO 24H", "-", 150],
    ["11 de nov. 2026", "CINEMA FAZ DE CONTA", "-", 64],
  ];
  return [[
    { x: 40, y: 790, t: "Banco Inter S.A. - Fatura do cartão", s: 9 },
    { x: 40, y: 765, t: "JOÃO FICTÍCIO DOS SANTOS (pessoa fictícia)", s: 10 },
    { x: 40, y: 745, t: "Data de Vencimento", s: 10 }, { x: 160, y: 745, t: "10/12/2026", s: 10 },
    { x: 40, y: 725, t: "Total da sua fatura", s: 10 }, { x: 160, y: 725, t: "R$ 1.214,02", s: 10 },
    { x: 40, y: 690, t: "Despesas da fatura", s: 11, b: 1 },
    { x: 40, y: 672, t: "CARTÃO 0000****0000", s: 9 },
    ...colunas(linhas, 654, 18, ([d, desc, sinal, v], y) => [
      { x: 40, y, t: d }, { x: 130, y, t: desc }, { x: 470, y, t: sinal === "+" ? "- +" : "-" }, { x: 490, y, t: `R$ ${br(v)}` },
    ]),
    { x: 40, y: 440, t: "Próxima fatura", s: 11, b: 1 },
    { x: 40, y: 422, t: "02 de dez. 2026" }, { x: 130, y: 422, t: "MOVEIS EXEMPLO LTDA (Parcela 09 de 10)" }, { x: 470, y: 422, t: "-" }, { x: 490, y: 422, t: "R$ 57,04" },
    { x: 40, y: 380, t: "EXEMPLO FICTÍCIO - gerado para teste do Raio-X da Fatura. Senha: 123456", s: 8 },
  ]];
}

// Itaú: duas colunas na mesma altura, "DD/MM LOJA 03/10 1.234,56" sem R$
function itau() {
  const esq = [
    ["05/11", "ELETRO FICTICIA 03/10", 289.9],
    ["06/11", "IFOOD *LANCHE EXEMPLO", 45.9],
    ["07/11", "SUPERMERCADO IMAGINARIO", 523.14],
    ["08/11", "UBER *TRIP", 31.2],
    ["09/11", "NETFLIX.COM", 55.9],
  ];
  const dir = [
    ["10/11", "DROGARIA INVENTADA", 76.5],
    ["11/11", "TENIS FAZ DE CONTA 07/08", 99.9],
    ["12/11", "GOOGLE ONE", 9.99],
    ["13/11", "ESTORNO LOJA X", -50],
    ["14/11", "REPASSE DE IOF", 2.8],
  ];
  // Os totais saem dos lançamentos, como a página calcula (QA-028): a fatura soma tudo (estorno
  // abate) e as próximas faturas somam as parcelas que faltam de cada compra parcelada.
  const todos = [...esq, ...dir];
  const total = todos.reduce((s, [, , v]) => s + v, 0);
  const proximas = todos.reduce((s, [, desc, v]) => {
    const p = desc.match(/(\d{2})\/(\d{2})$/);
    return p ? s + v * (+p[2] - +p[1]) : s;
  }, 0);
  return [[
    { x: 40, y: 790, t: "Itaú Unibanco - Itaucard (exemplo fictício)", s: 9 },
    { x: 40, y: 770, t: "CARLOS INVENTADO (pessoa fictícia)", s: 10 },
    { x: 40, y: 750, t: "Vencimento: 10/12/2026", s: 10 }, { x: 300, y: 750, t: "Emissão: 01/12/2026", s: 10 },
    { x: 40, y: 730, t: `Total desta fatura ${br(total)}`, s: 10 },
    { x: 40, y: 715, t: `Total para próximas faturas ${br(proximas)}`, s: 10 },
    { x: 40, y: 690, t: "Lançamentos: compras e saques", s: 11, b: 1 },
    ...colunas(esq, 672, 16, ([d, desc, v], y) => [{ x: 40, y, t: d }, { x: 75, y, t: desc }, { x: 250, y, t: br(v) }]),
    ...colunas(dir, 672, 16, ([d, desc, v], y) => [{ x: 310, y, t: d }, { x: 345, y, t: desc }, { x: 520, y, t: v < 0 ? `-${br(-v)}` : br(v) }]),
    { x: 40, y: 570, t: "Compras parceladas - próximas faturas", s: 11, b: 1 },
    { x: 40, y: 552, t: "05/12" }, { x: 75, y: 552, t: "ELETRO FICTICIA 04/10" }, { x: 250, y: 552, t: br(289.9) },
    { x: 40, y: 500, t: "EXEMPLO FICTÍCIO - gerado para teste do Raio-X da Fatura.", s: 8 },
  ]];
}

// Bradesco: parcela solta entre loja e cidade; crédito com "-" no fim; valor que desce de linha
function bradesco() {
  const linhas = [
    ["10/11", "FARMA2349 03/03 SAO JOSE", "89,90"],
    ["11/11", "CREDITO LOJA EXEMPLO", "20,00 -"],
    ["12/11", "PADARIA FICTICIA CENTRO", "18,75"],
    ["13/11", "MERCADO DO BAIRRO IMAGINARIO", "212,40"],
    ["14/11", "SMILES FIDELIDADE 02/06", "150,00"],
  ];
  return [[
    { x: 40, y: 790, t: "Bradesco Cartões (exemplo fictício)", s: 9 },
    { x: 40, y: 770, t: "ANA FICTÍCIA (pessoa fictícia)", s: 10 },
    { x: 40, y: 750, t: "Vencimento 15/12/2026", s: 10 },
    { x: 40, y: 725, t: "Histórico de Lançamentos", s: 11, b: 1 },
    ...colunas(linhas, 707, 16, ([d, desc, v], y) => [{ x: 40, y, t: d }, { x: 80, y, t: desc }, { x: 480, y, t: v }]),
    { x: 40, y: 627, t: "12/11" }, { x: 80, y: 627, t: "HOTEL INVENTADO PRAIA DO FIM DO MUNDO" },
    { x: 480, y: 611, t: "350,00" },
    { x: 40, y: 585, t: "TOTAL DA FATURA EM REAL 801,05", s: 10, b: 1 },
    { x: 40, y: 550, t: "EXEMPLO FICTÍCIO - gerado para teste do Raio-X da Fatura.", s: 8 },
  ]];
}

const saidas = [
  ["fatura-ficticia-nubank.pdf", gerarPDF(nubank())],
  ["fatura-ficticia-inter-senha-123456.pdf", gerarPDF(inter(), { senha: "123456" })],
  ["fatura-ficticia-itau.pdf", gerarPDF(itau())],
  ["fatura-ficticia-bradesco.pdf", gerarPDF(bradesco())],
];
for (const [nome, pdf] of saidas) {
  writeFileSync(join(pasta, nome), pdf);
  console.log(nome, pdf.length, "bytes");
}
