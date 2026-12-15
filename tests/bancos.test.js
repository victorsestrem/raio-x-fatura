// Leitura das linhas por banco, com linhas fictícias.
const test = require("node:test");
const assert = require("node:assert/strict");
const { agruparLinhas } = require("../src/linhas.js");
const { detectarBanco, acharVencimento, lerFatura } = require("../src/bancos.js");

const L = (...textos) => textos.map((texto) => ({ texto }));

test("agrupa pedaços do pdf.js em linhas pela posição, não pela ordem", () => {
  const item = (str, x, y, w = 30) => ({ str, transform: [10, 0, 0, 10, x, y], width: w, height: 10 });
  const linhas = agruparLinhas([
    item("120,00", 500, 700),
    item("12/11", 40, 700, 25),
    item("LOJA", 80, 700.4, 22),
    item("FICTICIA", 104, 700.2, 40),
    item("Vencimento:", 40, 750, 55),
    item("10/12/2026", 100, 750, 50),
  ]);
  assert.deepEqual(linhas.map((l) => l.texto), ["Vencimento: 10/12/2026", "12/11 LOJA FICTICIA 120,00"]);
});

test("detecta o banco pelo cabeçalho", () => {
  assert.equal(detectarBanco("Nu Pagamentos S.A. - Instituição de Pagamento"), "nubank");
  assert.equal(detectarBanco("Banco Inter S.A. Fatura do cartão"), "inter");
  assert.equal(detectarBanco("Itaú Unibanco - Itaucard"), "itau");
  assert.equal(detectarBanco("Bradesco Cartões"), "bradesco");
  assert.equal(detectarBanco("C6 Bank — Fatura"), "c6");
  assert.equal(detectarBanco("Banco Qualquer"), "generico");
});

test("vencimento nos formatos de cada banco", () => {
  assert.deepEqual(acharVencimento("Data de vencimento: 20 OUT 2026"), { dia: 20, mes: 10, ano: 2026 });
  assert.deepEqual(acharVencimento("Data de Vencimento 05/12/2026"), { dia: 5, mes: 12, ano: 2026 });
  assert.deepEqual(acharVencimento("Vencimento: 10/01/2027"), { dia: 10, mes: 1, ano: 2027 });
});

test("Nubank: compra, parcela, final do cartão e crédito com sinal de menos Unicode", () => {
  const f = lerFatura(L(
    "Nu Pagamentos S.A.",
    "Data de vencimento: 20 JAN 2027",
    "13 DEZ •••• 0000 Padaria Inventada R$ 23,50",
    "02 NOV Loja Exemplo - Parcela 3/10 R$ 120,00",
    "15 DEZ Estorno Loja X −R$ 40,00",
    "16 DEZ Pagamento em 16 DEZ −R$ 500,00",
  ));
  assert.equal(f.banco, "nubank");
  assert.equal(f.transacoes.length, 4);
  const [p, parc, est, pag] = f.transacoes;
  assert.deepEqual([p.descricao, p.valor, p.data.ano], ["Padaria Inventada", 23.5, 2026]);
  assert.deepEqual(parc.parcela, { loja: "Loja Exemplo", atual: 3, total: 10 });
  assert.equal(est.tipo, "credito");
  assert.equal(est.valor, -40);
  assert.equal(pag.tipo, "pagamento");
});

test("Inter: data por extenso, parcela 'de', crédito com '+', seção Próxima fatura fora", () => {
  const f = lerFatura(L(
    "Banco Inter S.A.",
    "Data de Vencimento 10/12/2026",
    "Despesas da fatura",
    "12 de nov. 2026 MOVEIS EXEMPLO (Parcela 08 de 10) - R$ 57,04",
    "13 de nov. 2026 PAGAMENTO ON LINE - + R$ 388,41",
    "Próxima fatura",
    "14 de dez. 2026 LOJA FUTURA (Parcela 02 de 05) - R$ 99,90",
  ));
  assert.equal(f.banco, "inter");
  const [m, pag, fut] = f.transacoes;
  assert.equal(m.valor, 57.04);
  assert.deepEqual([m.parcela.atual, m.parcela.total], [8, 10]);
  assert.equal(pag.tipo, "pagamento");
  assert.equal(fut.secao, "proximas");
});

test("Itaú: duas colunas na mesma linha, valor sem R$, próximas faturas fora", () => {
  const f = lerFatura(L(
    "Itaú Unibanco - Itaucard",
    "Vencimento: 10/12/2026",
    "Total para próximas faturas 1.000,00",
    "Lançamentos: compras e saques",
    "05/11 ELETRO FICTICIA 03/10 1.234,56 06/11 IFOOD *EXEMPLO 45,90",
    "07/11 ESTORNO LOJA X -50,00",
    "Compras parceladas - próximas faturas",
    "05/12 ELETRO FICTICIA 04/10 1.234,56",
  ));
  assert.equal(f.banco, "itau");
  const atuais = f.transacoes.filter((t) => t.secao === "atual");
  assert.equal(atuais.length, 3);
  assert.equal(atuais[0].valor, 1234.56);
  assert.deepEqual([atuais[0].parcela.atual, atuais[0].parcela.total], [3, 10]);
  assert.equal(atuais[1].descricao, "IFOOD *EXEMPLO");
  assert.equal(atuais[2].tipo, "credito");
  assert.equal(f.transacoes.filter((t) => t.secao === "proximas").length, 1);
});

test("Bradesco: parcela solta, crédito com '-' no fim, valor na linha de baixo", () => {
  const f = lerFatura(L(
    "Bradesco Cartões",
    "Vencimento 15/12/2026",
    "10/11 FARMA2349 03/03 SAO JOSE 89,90",
    "11/11 CREDITO LOJA 20,00 -",
    "12/11 HOTEL INVENTADO PRAIA DO FIM DO MUNDO",
    "350,00",
    "TOTAL DA FATURA 459,90",
  ));
  assert.equal(f.banco, "bradesco");
  assert.equal(f.transacoes.length, 3);
  const [farma, cred, hotel] = f.transacoes;
  assert.deepEqual([farma.parcela.atual, farma.parcela.total, farma.valor], [3, 3, 89.9]);
  assert.equal(cred.valor, -20);
  assert.equal(cred.tipo, "credito");
  assert.deepEqual([hotel.descricao, hotel.valor], ["HOTEL INVENTADO PRAIA DO FIM DO MUNDO", 350]);
});

test("C6 (não confirmado): mês minúsculo, valor sem R$", () => {
  const f = lerFatura(L("C6 Bank", "Vencimento: 10/06/2026", "01 mai LANCHONETE FICTICIA 102,99"));
  assert.equal(f.banco, "c6");
  assert.equal(f.transacoes[0].valor, 102.99);
  assert.ok(f.avisos.some((a) => a.includes("C6")));
});

test("compra de dezembro numa fatura que vence em janeiro fica no ano anterior", () => {
  const f = lerFatura(L("Itaucard", "Vencimento: 10/01/2027", "28/12 LOJA 10,00"));
  assert.equal(f.transacoes[0].data.ano, 2026);
});

test("sem vencimento, o ano vem de `hoje`, não do relógio", () => {
  const hoje = new Date(2031, 4, 20);
  const f = lerFatura(L("Itaucard", "28/12 LOJA 10,00"), undefined, hoje);
  assert.equal(f.transacoes[0].data.ano, 2031);
  const r = require("../src/analise.js").analisar(L("Itaucard", "28/12 LOJA PARC 01/03 30,00"), {}, undefined, hoje);
  assert.deepEqual(r.parcelas.curva.map((c) => c.mes.ano), [2031, 2032, 2032]);
});

test("Itaú: texto da coluna ao lado e lista de próximas faturas não viram compra", () => {
  const L = (texto) => ({ texto });
  const f = lerFatura([
    L("ITAU Vencimento: 21/12/2026"),
    L("13/09 LOJA A 03/10 65,31"),
    L("29/11 LOJA B 01/06 28,14"), L("29/11 LOJA B 02/06 28,11"), L("29/11 LOJA B 03/06 28,11"),
    L("02/12 LOJA C 01/06 807,86"),
    L("08/12 LOJA D 01/02 75,99 Limite total de crédito 61.000,00"),
    L("DATA ESTABELECIMENTO VALOR EM R$"),
    L("13/09 LOJA A 04/10 65,31"),
    L("02/12 LOJA C 02/06 807,81"),
    L("08/12 LOJA D 02/02 75,98"),
    L("Compras parceladas - próximas faturas Multa por atraso 2,00 % 0,00"),
    L("06/11 LOJA E 15/18 261,15"),
  ], "itau");
  const atual = f.transacoes.filter((t) => t.secao === "atual");
  assert.equal(atual.length, 6); // A 03/10, B 01..03/06 (sequência real), C 01/06, D 01/02
  assert.equal(atual.find((t) => t.descricao.startsWith("LOJA D")).valor, 75.99);
  assert.equal(f.transacoes.filter((t) => t.secao === "proximas").length, 4);
});
