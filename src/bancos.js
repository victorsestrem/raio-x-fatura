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
  const DESCRICAO_MAX = 150; // caracteres entre a data e o valor (loja, cidade, parcela)

  const NOME_DO_BANCO = {
    nubank: "Nubank",
    inter: "Inter",
    itau: "Itaú",
    bradesco: "Bradesco",
    c6: "C6 Bank",
    generico: "Banco não reconhecido",
  };

  /** Banco pelo texto da fatura: "nubank", "inter", "c6", "bradesco", "itau" ou "generico". */
  function detectarBanco(texto) {
    const t = U.normalizar(texto);
    if (/\bNU PAGAMENTOS\b|\bNUBANK\b/.test(t)) return "nubank";
    if (/\bBANCO INTER\b|\bINTER CO\b|\bINTER&CO\b/.test(t) || interAntesDeCartao(t)) return "inter";
    if (/\bC6 BANK\b|\bBANCO C6\b|\bC6 CARBON\b/.test(t)) return "c6";
    if (/\bBRADESCO\b/.test(t)) return "bradesco";
    if (/\bITAU\b|\bITAUCARD\b/.test(t)) return "itau";
    return "generico";
  }

  // "INTER" com "CARTAO" depois dele (o texto já vem normalizado, numa linha só). A regex
  // /INTER.*CARTAO/ recomeçava em cada "INTER" e andava até o fim do texto: tempo com o quadrado do
  // tamanho num PDF montado para travar (QA-024). Basta procurar "CARTAO" depois do primeiro "INTER".
  function interAntesDeCartao(t) {
    const i = t.search(/\bINTER\b/);
    return i >= 0 && /\bCARTAO\b/.test(t.slice(i));
  }

  /** Data de vencimento escrita na fatura -> { dia, mes, ano }, ou null. */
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

  // Leitor de uma transação por linha. O padrão marca os grupos dia, mes (nome), ano (se houver),
  // descricao, credito (o sinal, se houver) e valor.
  function porLinha(padrao) {
    const re = new RegExp(padrao, "i");
    return (linha) => {
      const g = (linha.match(re) || {}).groups;
      if (!g) return [];
      const v = U.valorBR(g.valor);
      return [{ dia: +g.dia, mes: U.mesDeNome(g.mes), ano: g.ano && +g.ano, descricao: g.descricao, valor: g.credito ? -v : v }];
    };
  }

  const LEITORES = {
    // "13 SET •••• 1234 LOJA - Parcela 3/10 R$ 1.234,56"  ·  crédito com "−R$"
    nubank: porLinha(`^(?<dia>\\d{2}) (?<mes>${MES})\\s+(?:[•*.]{4}\\s*\\d{4}\\s+)?(?<descricao>.+?)\\s+(?<credito>${MENOS})?\\s*R\\$\\s*(?<valor>${VALOR})$`),

    // "12 de out. 2025 LOJA (Parcela 08 de 10) - R$ 57,04"  ·  crédito "- + R$ 388,41"
    inter: porLinha(`^(?<dia>\\d{1,2}) de (?<mes>${MES})[a-z]*\\.? (?:de )?(?<ano>\\d{4})\\s+(?<descricao>.+?)\\s+(?:${MENOS}\\s*)?(?<credito>\\+)?\\s*R\\$\\s*(?<valor>${VALOR})$`),

    // "DD/MM LOJA 03/10 1.234,56" — Itaú e Bradesco. Itaú pode ter duas colunas na mesma linha;
    // Bradesco marca crédito com "-" no fim. Itaú, com "-" antes do valor.
    // Devolve também onde a descrição começa e onde o lançamento acaba no texto (pos, fim).
    // A descrição tem teto: sem ele, cada "dd/mm" da linha faria a busca andar até o fim dela (QA-024).
    ddmm(linha) {
      const re = new RegExp(`(?:^|\\s)(\\d{2})\\/(\\d{2})\\s+(.{1,${DESCRICAO_MAX}}?)\\s+(${MENOS}\\s?)?${VALOR}(\\s?${MENOS})?(?=\\s+\\d{2}\\/\\d{2}\\s|\\s+[^\\d\\s]|$)`, "gd");
      const saida = [];
      let m;
      while ((m = re.exec(linha))) {
        const dia = +m[1];
        const mes = +m[2];
        if (dia < 1 || dia > 31 || mes < 1 || mes > 12) continue;
        const v = U.valorBR(m[5]);
        saida.push({ dia, mes, descricao: m[3], valor: m[4] || m[6] ? -v : v, pos: m.indices[3][0], fim: re.lastIndex });
      }
      return saida;
    },

    // C6 (não confirmado): "01 mai LOJA 102,99"
    c6: porLinha(`^(?<dia>\\d{2}) (?<mes>${MES})\\.?\\s+(?<descricao>.+?)\\s+(?<credito>${MENOS})?\\s*(?:R\\$\\s*)?(?<valor>${VALOR})$`),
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
  const PROXIMAS_COM_COLUNA = /^COMPRAS PARCELADAS PROXIMAS FATURAS\b/;
  const INICIO_ATUAL = /^(LANCAMENTOS|DESPESAS DA FATURA|HISTORICO DE LANCAMENTOS|TRANSACOES|COMPRAS E SAQUES|LANCAMENTOS NACIONAIS|LANCAMENTOS INTERNACIONAIS)\b/;
  const PAGAMENTO = /\b(PAGAMENTO|PAGTO|PGTO|ESTORNO|CREDITO DE|CREDITO PROV|DEVOLUCAO|CANC|CANCELAMENTO)\b/;
  const LINHA_DE_TOTAL = /^(TOTAL|SUBTOTAL|SALDO|LIMITE|FATURA ANTERIOR|VALOR MINIMO)/;

  // Linha de fatura de verdade tem menos de 200 caracteres (a dos exemplos, até 75). Linha enorme é
  // lixo ou PDF montado para travar: algumas buscas abaixo crescem com o quadrado do tamanho da linha
  // e rodam depois do corte de 8 s do pdf.js (QA-024). Ela é ignorada antes de qualquer busca.
  const LINHA_MAX = 1000;
  // Fatura de cartão tem dezenas ou centenas de lançamentos. Muito mais que isso não é fatura e
  // travaria a tela, que monta uma linha de tabela por compra (QA-029).
  const LANCAMENTOS_MAX = 5000;

  /**
   * Lê a fatura inteira: banco, vencimento, avisos e transações (compra, crédito; seção atual ou próximas).
   * @param {{texto: string, partes?: object[]}[]} todasAsLinhas saída de linhas.agruparLinhas, todas as páginas em ordem
   * @param {string} [bancoForcado] pula a detecção (testes)
   * @param {Date} [hoje] para o ano das compras quando a fatura não diz o vencimento
   */
  function lerFatura(todasAsLinhas, bancoForcado, hoje = new Date()) {
    const linhas = todasAsLinhas.filter((l) => l.texto.length <= LINHA_MAX);
    const textoTodo = linhas.map((l) => l.texto).join("\n");
    const banco = bancoForcado || detectarBanco(textoTodo);
    const vencimento = acharVencimento(textoTodo);
    const avisos = [];
    if (banco === "generico") avisos.push("Banco não reconhecido: leitura aproximada.");
    if (banco === "c6") avisos.push("O formato do C6 ainda não foi conferido com uma fatura real: leitura aproximada.");
    const longas = todasAsLinhas.length - linhas.length;
    if (longas) avisos.push(`Ignorei ${longas} linha(s) longa(s) demais para ser de uma fatura.`);

    const leitores = LEITOR_DO_BANCO[banco].map((n) => LEITORES[n]);
    const transacoes = [];
    let secao = "atual";
    let pendente = null; // linha com data e descrição, sem valor (Bradesco)

    // Lê uma linha; devolve os lançamentos que achou nela (com pos/fim no texto, quando o leitor sabe).
    function lerLinha(l) {
      const norm = U.normalizar(l.texto);
      const temValor = /\d,\d{2}(?!\d)/.test(l.texto);
      // Itaú: o título "Compras parceladas - próximas faturas" divide a linha com a coluna de juros (tem valor)
      if ((!temValor && INICIO_PROXIMAS.test(norm)) || PROXIMAS_COM_COLUNA.test(norm)) { secao = "proximas"; return []; }
      if (!temValor && INICIO_ATUAL.test(norm)) { secao = "atual"; return []; }
      if (LINHA_DE_TOTAL.test(norm)) { pendente = null; return []; }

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
        return [];
      }

      const novas = [];
      for (const a of achadas) {
        const descricao = a.descricao.replace(/\s+/g, " ").trim();
        const normDesc = U.normalizar(descricao);
        let tipo = "compra";
        if (/\b(PAGAMENTO|PAGTO|PGTO)\b/.test(normDesc)) tipo = "pagamento";
        else if (a.valor < 0 || PAGAMENTO.test(normDesc)) tipo = "credito";
        // Estorno também guarda a parcela ("CANC PARCELA 02/06"): é assim que ele acha a compra que desfaz.
        const t = {
          data: { dia: a.dia, mes: a.mes, ano: a.ano || anoDaCompra(a.mes, vencimento, hoje) },
          descricao,
          valor: Math.abs(a.valor) * (tipo === "compra" ? 1 : -1),
          tipo,
          secao,
          parcela: tipo === "pagamento" ? null : P.extrairParcela(descricao),
        };
        transacoes.push(t);
        novas.push({ t, pos: a.pos, fim: a.fim });
      }
      return novas;
    }

    const esperando = []; // Itaú: compras à espera da categoria, uma por coluna da página
    for (const l of linhas) {
      const novas = lerLinha(l);
      if (banco === "itau") ligarCategorias(l, novas, esperando);
      if (transacoes.length > LANCAMENTOS_MAX) throw muitosLancamentos();
    }

    if (banco === "itau") marcarProximasRepetidas(transacoes);
    if (!vencimento) avisos.push("Não achei a data de vencimento: as datas das parcelas são aproximadas.");
    return { banco, nomeBanco: NOME_DO_BANCO[banco], vencimento, transacoes, avisos };
  }

  // Itaú: embaixo de cada compra vem a categoria do banco e a cidade ("restaurante SAO PAULO"),
  // começando no mesmo x da loja. As duas colunas da página se misturam no texto; o x separa.
  // Palavra do banco -> nossa categoria. "outros" e "serviços" não dizem nada: ficam com o dicionário.
  const CATEGORIA_ITAU = {
    RESTAURANTE: "Alimentação",
    SUPERMERCADO: "Mercado", SUPERMARKET: "Mercado",
    VESTUARIO: "Compras", ELETRONICOS: "Compras", RETAIL: "Compras",
    TRANSPORTE: "Transporte", AUTOMOBILE: "Transporte",
    VIAGEM: "Lazer e viagem", AIRLINE: "Lazer e viagem", HOTEL: "Lazer e viagem", LAZER: "Lazer e viagem",
    SAUDE: "Saúde", HEALTH: "Saúde",
    EDUCACAO: "Educação",
    CASA: "Casa e contas",
    SERVICOS: null, OUTROS: null,
  };
  const MESMA_COLUNA = 2; // pontos de folga no x

  function xNaPosicao(linha, i) {
    let x = null;
    for (const p of linha.partes || []) {
      if (p.i > i) break;
      x = p.x;
    }
    return x;
  }

  function ligarCategorias(l, novas, esperando) {
    if (!l.partes) return;
    for (const n of novas) {
      if (n.t.tipo !== "compra" || n.t.secao !== "atual" || n.pos == null) continue;
      const x = xNaPosicao(l, n.pos);
      if (x == null) continue;
      const k = esperando.findIndex((e) => Math.abs(e.x - x) <= MESMA_COLUNA);
      if (k >= 0) esperando.splice(k, 1);
      esperando.push({ x, t: n.t });
    }
    for (const p of l.partes) {
      if (novas.some((n) => n.pos != null && p.i >= n.pos - 6 && p.i < n.fim)) continue; // pedaço de um lançamento
      const palavra = U.normalizar(l.texto.slice(p.i).split(" ")[0]);
      if (!Object.hasOwn(CATEGORIA_ITAU, palavra)) continue;
      const k = esperando.findIndex((e) => Math.abs(e.x - p.x) <= MESMA_COLUNA);
      if (k < 0) continue;
      const [e] = esperando.splice(k, 1);
      e.t.categoriaBanco = CATEGORIA_ITAU[palavra];
    }
  }

  // Itaú: a lista "Compras parceladas - próximas faturas" divide a página com os lançamentos do
  // adicional e perde o título no texto. Cada item dela é a parcela seguinte (k+1/n) de uma compra
  // desta fatura: mesma data, mesma loja, mesmo valor (o arredondamento varia até 1 centavo por parcela).
  // Sequência de 3+ parcelas na mesma data é lançamento real (parcelas adiantadas), não lista.
  function marcarProximasRepetidas(transacoes) {
    const grupos = new Map();
    for (const t of transacoes) {
      if (t.tipo !== "compra" || t.secao !== "atual" || !t.parcela) continue;
      const k = `${t.data.dia}/${t.data.mes}|${U.normalizar(t.parcela.loja)}|${t.parcela.total}`;
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(t);
    }
    for (const g of grupos.values()) {
      if (g.length !== 2) continue;
      const [a, b] = g[0].parcela.atual < g[1].parcela.atual ? g : [g[1], g[0]];
      if (b.parcela.atual === a.parcela.atual + 1 && Math.abs(a.valor - b.valor) <= 0.01 * a.parcela.total + 0.001) b.secao = "proximas";
    }
  }

  // Mesmo nome de erro do teto do PDF (src/leitor-pdf.js): a tela mostra a mensagem como está.
  function muitosLancamentos() {
    const e = new Error(`Este PDF tem mais de ${LANCAMENTOS_MAX} lançamentos. Uma fatura de cartão tem bem menos: confira se escolheu o arquivo certo.`);
    e.name = "LimiteExcedido";
    return e;
  }

  // Nubank e Itaú só mostram dia/mês: o ano sai do vencimento (sem ele, do ano de `hoje`).
  function anoDaCompra(mes, vencimento, hoje) {
    if (!vencimento) return hoje.getFullYear();
    return mes > vencimento.mes ? vencimento.ano - 1 : vencimento.ano;
  }

  const api = { detectarBanco, acharVencimento, lerFatura, LINHA_MAX, LANCAMENTOS_MAX };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).bancos = api;
})(globalThis);
