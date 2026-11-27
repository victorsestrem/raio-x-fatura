// Parcelas por banco, com linhas fictícias. Roda com: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { extrairParcela, calcularParcelas, fraseAlivio } = require("../src/parcelas.js");

test("Nubank: 'LOJA - Parcela 3/10'", () => {
  assert.deepEqual(extrairParcela("LOJA DO ZE - Parcela 3/10"), { loja: "LOJA DO ZE", atual: 3, total: 10 });
});

test("Inter: '(Parcela 08 de 10)'", () => {
  assert.deepEqual(extrairParcela("MOVEIS EXEMPLO (Parcela 08 de 10)"), { loja: "MOVEIS EXEMPLO", atual: 8, total: 10 });
});

test("Itaú: '03/10' no fim", () => {
  assert.deepEqual(extrairParcela("ELETRO FICTICIA 03/10"), { loja: "ELETRO FICTICIA", atual: 3, total: 10 });
});

test("Bradesco: '03/03' solto entre loja e cidade", () => {
  assert.deepEqual(extrairParcela("FARMA2349 03/03 SAO JOSE"), { loja: "FARMA2349 SAO JOSE", atual: 3, total: 3 });
});

test("Bradesco app: '(03/10)'", () => {
  assert.deepEqual(extrairParcela("TENIS INVENTADO (03/10)"), { loja: "TENIS INVENTADO", atual: 3, total: 10 });
});

test("genérico: 'PARC 02/12' e 'PARCELA 2 DE 6'", () => {
  assert.equal(extrairParcela("CURSO X PARC 02/12").total, 12);
  assert.equal(extrairParcela("CURSO X PARCELA 2 DE 6").atual, 2);
});

test("sem parcela e números que não são parcela", () => {
  assert.equal(extrairParcela("NETFLIX.COM"), null);
  assert.equal(extrairParcela("LOJA 15/11"), null); // atual > total: é data, não parcela
  assert.equal(extrairParcela("LOJA 1/1"), null); // total 1 não é parcelado
  assert.equal(extrairParcela("POSTO 24 HORAS"), null);
});

function compra(descricao, valor, secao = "atual") {
  return { descricao, valor, secao, tipo: "compra", parcela: extrairParcela(descricao) };
}

test("quanto falta, quando acaba e alívio mês a mês", () => {
  const venc = { ano: 2026, mes: 12 };
  const r = calcularParcelas([
    compra("TV FICTICIA - Parcela 3/10", 200),   // faltam 7 -> última jul/2027, alívio ago/2027
    compra("SOFA EXEMPLO - Parcela 10/10", 150), // última agora -> alívio jan/2027
    compra("CELULAR X - Parcela 11/12", 100),    // falta 1 -> última jan/2027, alívio fev/2027
    compra("FONE Y - Parcela 5/6", 50),          // falta 1 -> alívio fev/2027
    compra("MERCADO", 300),                      // não é parcela
    compra("BIKE - Parcela 1/2", 999, "proximas"), // próximas faturas: fora da conta
  ], venc);

  assert.equal(r.itens.length, 4);
  assert.equal(r.totalMes, 500);
  assert.equal(r.totalFalta, 200 * 7 + 100 + 50);
  const tv = r.itens.find((i) => i.loja === "TV FICTICIA");
  assert.deepEqual(tv.ultima, { ano: 2027, mes: 7 });
  assert.equal(tv.falta, 1400);

  assert.deepEqual(r.alivio.map((a) => [a.mes.ano, a.mes.mes, a.cai, a.quantas]), [
    [2027, 1, 150, 1],
    [2027, 2, 150, 2],
    [2027, 8, 200, 1],
  ]);
  assert.equal(fraseAlivio(r.alivio[1]), "Em fevereiro de 2027 a fatura cai R$ 150,00: acabam 2 parcelas.");

  assert.equal(r.curva[0].valor, 500); // dez/2026
  assert.equal(r.curva[1].valor, 350); // jan/2027: sofá saiu
  assert.equal(r.curva[2].valor, 200); // fev/2027: só a TV
  assert.equal(r.curva.length, 8);     // dez/2026 até jul/2027
});
