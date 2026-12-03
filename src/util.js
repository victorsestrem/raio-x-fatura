// Utilidades: valores em reais, meses, texto normalizado.
// Roda no navegador (script clássico, vira RaioX.util) e no Node (require), sem dependência.
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;

  const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
  const MESES_NOME = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
    "setembro", "outubro", "novembro", "dezembro"];

  function semAcento(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  // "Pão de Açúcar*Loja 12" -> "PAO DE ACUCAR LOJA 12"
  function normalizar(s) {
    return semAcento(s).toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }

  // "1.234,56" -> 1234.56 (só o número, sem sinal)
  function valorBR(txt) {
    const m = String(txt).match(/(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})(?!\d)/);
    if (!m) return null;
    return Number(m[1].replace(/\./g, "") + "." + m[2]);
  }

  // "out", "OUT.", "Outubro" -> 10
  function mesDeNome(s) {
    const i = MESES.indexOf(semAcento(s).toUpperCase().slice(0, 3));
    return i < 0 ? null : i + 1;
  }

  function somarMeses(ref, n) {
    const t = ref.ano * 12 + (ref.mes - 1) + n;
    return { ano: Math.floor(t / 12), mes: (t % 12) + 1 };
  }

  function nomeMes(ref) {
    return `${MESES_NOME[ref.mes - 1]} de ${ref.ano}`;
  }

  function centavos(v) {
    return Math.round(v * 100) / 100;
  }

  // Separa a lista por chave: Map(chave -> itens com essa chave), na ordem em que aparecem.
  function agrupar(lista, chaveDe) {
    const grupos = new Map();
    for (const item of lista) {
      const chave = chaveDe(item);
      if (!grupos.has(chave)) grupos.set(chave, []);
      grupos.get(chave).push(item);
    }
    return grupos;
  }

  // { dia: 5, mes: 3 } -> "05/03"
  function dataCurta(d) {
    return `${String(d.dia).padStart(2, "0")}/${String(d.mes).padStart(2, "0")}`;
  }

  function dinheiro(v) {
    return centavos(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  const api = { MESES, MESES_NOME, semAcento, normalizar, valorBR, mesDeNome, somarMeses, nomeMes, centavos, dataCurta, dinheiro, agrupar };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).util = api;
})(globalThis);
