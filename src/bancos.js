// Leitores por banco: transformam as linhas da fatura em transações.
// Formatos tirados da pesquisa (docs/PESQUISA.md, seção 2), sem fatura real conferida ainda.
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;
  const U = emNode ? require("./util.js") : raiz.RaioX.util;
  const P = emNode ? require("./parcelas.js") : raiz.RaioX.parcelas;

  const MES = "(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)";
  const VALOR = "(\\d{1,3}(?:\\.\\d{3})*,\\d{2})";
  const MENOS = "[-−–]"; // hífen, sinal de menos Unicode (Nubank) e meia-risca

  const BANCOS = {
    nubank: { nome: "Nubank", senha: "A fatura do Nubank costuma vir sem senha." },
    inter: { nome: "Inter", senha: "No Inter, a senha são os 6 primeiros dígitos do seu CPF." },
    itau: { nome: "Itaú", senha: "Tente a senha que o Itaú informou no e-mail da fatura." },
    bradesco: { nome: "Bradesco", senha: "Tente a senha que o Bradesco informou no e-mail da fatura." },
    c6: { nome: "C6 Bank", senha: "No C6, a senha são os 6 primeiros dígitos do seu CPF ou CNPJ." },
    generico: { nome: "Banco não reconhecido", senha: "Use a senha que o banco informou junto com a fatura." },
  };

  // Ordem importa: o mais específico primeiro.
  function detectarBanco(texto) {
    const t = U.normalizar(texto);
    if (/\bNU PAGAMENTOS\b|\bNUBANK\b/.test(t)) return "nubank";
    if (/\bBANCO INTER\b|\bINTER CO\b|\bINTER&CO\b/.test(t) || /\bINTER\b.*\bCARTAO\b/.test(t)) return "inter";
    if (/\bC6 BANK\b|\bBANCO C6\b|\bC6 CARBON\b/.test(t)) return "c6";
    if (/\bBRADESCO\b/.test(t)) return "bradesco";
    if (/\bITAU\b|\bITAUCARD\b/.test(t)) return "itau";
    return "generico";
  }

  // Vencimento -> { dia, mes, ano } ou null
  function acharVencimento(texto) {
    const t = U.semAcento(texto);
    let m = t.match(/vencimento:?\s*(\d{2})\/(\d{2})\/(\d{4})/i);
    if (m) return { dia: +m[1], mes: +m[2], ano: +m[3] };
    m = t.match(new RegExp(`vencimento:?\\s*(\\d{2})\\s+${MES}\\.?\\s+(\\d{4})`, "i"));
    if (m) return { dia: +m[1], mes: U.mesDeNome(m[2]), ano: +m[3] };
    m = t.match(new RegExp(`vencimento:?\\s*(\\d{1,2})\\s+de\\s+${MES}[a-z]*\\.?\\s+(?:de\\s+)?(\\d{4})`, "i"));
    if (m) return { dia: +m[1], mes: U.mesDeNome(m[2]), ano: +m[3] };
    return null;
  }

  // Cada leitor recebe o texto de uma linha e devolve 0, 1 ou mais transações cruas
  // { dia, mes, ano?, descricao, valor } — valor negativo é crédito/pagamento.
  const LEITORES = {
    // "13 SET •••• 1234 LOJA - Parcela 3/10 R$ 1.234,56"  ·  crédito com "−R$"
    nubank(linha) {
      const re = new RegExp(`^(\\d{2}) ${MES}\\s+(?:[•*.]{4}\\s*\\d{4}\\s+)?(.+?)\\s+(${MENOS})?\\s*R\\$\\s*${VALOR}$`, "i");
      const m = linha.match(re);
      if (!m) return [];
      const v = U.valorBR(m[5]);
      return [{ dia: +m[1], mes: U.mesDeNome(m[2]), descricao: m[3], valor: m[4] ? -v : v }];
    },

    // "12 de out. 2025 LOJA (Parcela 08 de 10) - R$ 57,04"  ·  crédito "- + R$ 388,41"
    inter(linha) {
      const re = new RegExp(`^(\\d{1,2}) de ${MES}[a-z]*\\.? (?:de )?(\\d{4})\\s+(.+?)\\s+(?:${MENOS}\\s*)?(\\+)?\\s*R\\$\\s*${VALOR}$`, "i");
      const m = linha.match(re);
      if (!m) return [];
      const v = U.valorBR(m[6]);
      return [{ dia: +m[1], mes: U.mesDeNome(m[2]), ano: +m[3], descricao: m[4], valor: m[5] ? -v : v }];
    },

    // "DD/MM LOJA 03/10 1.234,56" — Itaú e Bradesco. Itaú pode ter duas colunas na mesma linha;
    // Bradesco marca crédito com "-" no fim. Itaú, com "-" antes do valor.
    ddmm(linha) {
      const re = new RegExp(`(?:^|\\s)(\\d{2})\\/(\\d{2})\\s+(.+?)\\s+(${MENOS}\\s?)?${VALOR}(\\s?${MENOS})?(?=\\s+\\d{2}\\/\\d{2}\\s|$)`, "g");
      const saida = [];
      let m;
      while ((m = re.exec(linha))) {
        const dia = +m[1];
        const mes = +m[2];
        if (dia < 1 || dia > 31 || mes < 1 || mes > 12) continue;
        const v = U.valorBR(m[5]);
        saida.push({ dia, mes, descricao: m[3], valor: m[4] || m[6] ? -v : v });
      }
      return saida;
    },

    // C6 (não confirmado): "01 mai LOJA 102,99"
    c6(linha) {
      const re = new RegExp(`^(\\d{2}) ${MES}\\.?\\s+(.+?)\\s+(${MENOS})?\\s*(?:R\\$\\s*)?${VALOR}$`, "i");
      const m = linha.match(re);
      if (!m) return [];
      const v = U.valorBR(m[5]);
      return [{ dia: +m[1], mes: U.mesDeNome(m[2]), descricao: m[3], valor: m[4] ? -v : v }];
    },
  };

  const LEITOR_DO_BANCO = {
    nubank: ["nubank"],
    inter: ["inter"],
    itau: ["ddmm"],
    bradesco: ["ddmm"],
    c6: ["c6", "nubank"],
    generico: ["nubank", "inter", "ddmm", "c6"],
  };

  // Linha de valor sozinha (Bradesco: cidade comprida empurra o valor para a linha de baixo)
  const SO_VALOR = new RegExp(`^(${MENOS}\\s?)?(?:R\\$\\s*)?${VALOR}(\\s?${MENOS})?$`);

  const INICIO_PROXIMAS = /^(COMPRAS PARCELADAS PROXIMAS FATURAS|PROXIMAS FATURAS|PROXIMA FATURA|LANCAMENTOS FUTUROS)\b/;
  const INICIO_ATUAL = /^(LANCAMENTOS|DESPESAS DA FATURA|HISTORICO DE LANCAMENTOS|TRANSACOES|COMPRAS E SAQUES|LANCAMENTOS NACIONAIS|LANCAMENTOS INTERNACIONAIS)\b/;
  const PAGAMENTO = /\b(PAGAMENTO|PAGTO|PGTO|ESTORNO|CREDITO DE|DEVOLUCAO)\b/;
  const LINHA_DE_TOTAL = /^(TOTAL|SUBTOTAL|SALDO|LIMITE|FATURA ANTERIOR|VALOR MINIMO)/;

  // linhas: [{ texto, pagina }] (saída de linhas.agruparLinhas, todas as páginas em ordem)
  function lerFatura(linhas, bancoForcado) {
    const textoTodo = linhas.map((l) => l.texto).join("\n");
    const banco = bancoForcado || detectarBanco(textoTodo);
    const vencimento = acharVencimento(textoTodo);
    const avisos = [];
    if (banco === "generico") avisos.push("Banco não reconhecido: leitura aproximada.");
    if (banco === "c6") avisos.push("O formato do C6 ainda não foi conferido com uma fatura real: leitura aproximada.");

    const leitores = LEITOR_DO_BANCO[banco].map((n) => LEITORES[n]);
    const transacoes = [];
    let secao = "atual";
    let pendente = null; // linha com data e descrição, sem valor (Bradesco)

    linhas.forEach((l, indice) => {
      const norm = U.normalizar(l.texto);
      const temValor = /\d,\d{2}(?!\d)/.test(l.texto);
      if (!temValor && INICIO_PROXIMAS.test(norm)) { secao = "proximas"; return; }
      if (!temValor && INICIO_ATUAL.test(norm)) { secao = "atual"; return; }
      if (LINHA_DE_TOTAL.test(norm)) { pendente = null; return; }

      let achadas = [];
      for (const ler of leitores) {
        achadas = ler(l.texto);
        if (achadas.length) break;
      }
      if (!achadas.length && pendente && SO_VALOR.test(l.texto.trim())) {
        const m = l.texto.trim().match(SO_VALOR);
        const v = U.valorBR(m[2]);
        achadas = [{ dia: pendente.dia, mes: pendente.mes, descricao: pendente.descricao, valor: m[1] || m[3] ? -v : v }];
      }
      pendente = null;
      if (!achadas.length) {
        const sem = l.texto.match(/^(\d{2})\/(\d{2})\s+(\D.+)$/);
        if (sem && !temValor) pendente = { dia: +sem[1], mes: +sem[2], descricao: sem[3] };
        return;
      }

      for (const a of achadas) {
        const descricao = a.descricao.replace(/\s+/g, " ").trim();
        const normDesc = U.normalizar(descricao);
        let tipo = "compra";
        if (/\b(PAGAMENTO|PAGTO|PGTO)\b/.test(normDesc)) tipo = "pagamento";
        else if (a.valor < 0 || PAGAMENTO.test(normDesc)) tipo = "credito";
        transacoes.push({
          data: { dia: a.dia, mes: a.mes, ano: a.ano || anoDaCompra(a.mes, vencimento) },
          descricao,
          valor: Math.abs(a.valor) * (tipo === "compra" ? 1 : -1),
          tipo,
          secao,
          parcela: tipo === "compra" ? P.extrairParcela(descricao) : null,
          pagina: l.pagina,
          linha: indice,
        });
      }
    });

    if (!vencimento) avisos.push("Não achei a data de vencimento: as datas das parcelas são aproximadas.");
    return { banco, nomeBanco: BANCOS[banco].nome, vencimento, transacoes, linhasLidas: linhas.length, avisos };
  }

  // Nubank e Itaú só mostram dia/mês: o ano sai do vencimento.
  function anoDaCompra(mes, vencimento) {
    if (!vencimento) return new Date().getFullYear();
    return mes > vencimento.mes ? vencimento.ano - 1 : vencimento.ano;
  }

  const api = { BANCOS, detectarBanco, acharVencimento, lerFatura, LEITORES };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).bancos = api;
})(globalThis);
