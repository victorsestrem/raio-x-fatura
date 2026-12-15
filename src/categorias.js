// Categorias e assinaturas por dicionário de comerciantes (sem IA).
// A pessoa pode corrigir a categoria de uma loja; a correção fica no navegador (localStorage).
(function (raiz) {
  "use strict";
  const emNode = typeof module === "object" && module.exports;
  const U = emNode ? require("./util.js") : raiz.RaioX.util;

  const CATEGORIAS = ["Alimentação", "Mercado", "Transporte", "Saúde", "Compras", "Assinaturas",
    "Casa e contas", "Lazer e viagem", "Educação", "Pets", "Beleza", "Tarifas e juros", "Outros"];

  // Assinaturas: [padrão no texto normalizado, nome mostrado]
  const ASSINATURAS = [
    [/\bNETFLIX\b/, "Netflix"],
    [/\bSPOTIFY\b/, "Spotify"],
    [/\bDEEZER\b/, "Deezer"],
    [/\bYOUTUBE ?PREMIUM\b|\bGOOGLE YOUTUBE\b|\bYOUTUBEPREMIUM\b/, "YouTube Premium"],
    [/\bGOOGLE ONE\b|\bGOOGLE STORAGE\b|\bGOOGLE GSUITE\b|\bGOOGLE WORKSPACE\b/, "Google One / Workspace"],
    [/\bAPPLE COM BILL\b|\bAPPLE COM\b|\bITUNES\b|\bICLOUD\b/, "Apple (iCloud / App Store)"],
    [/\bAMAZON PRIME\b|\bPRIME VIDEO\b|\bPRIMEVIDEO\b|\bAMAZONPRIME\b/, "Amazon Prime"],
    [/\bKINDLE UNLTD\b|\bKINDLE UNLIMITED\b/, "Kindle Unlimited"],
    [/\bDISNEY\b/, "Disney+"],
    [/\bHBO ?MAX\b|\bMAX COM\b|\bWARNER\b/, "Max"],
    [/\bGLOBOPLAY\b|\bGLOBO PLAY\b/, "Globoplay"],
    [/\bPARAMOUNT\b/, "Paramount+"],
    [/\bCRUNCHYROLL\b/, "Crunchyroll"],
    [/\bTELECINE\b/, "Telecine"],
    [/\bMICROSOFT\b|\bXBOX\b|\bMSFT\b/, "Microsoft / Xbox"],
    [/\bPLAYSTATION\b|\bSONY PLAYSTATION\b|\bPSN\b/, "PlayStation Plus"],
    [/\bADOBE\b/, "Adobe"],
    [/\bOPENAI\b|\bCHATGPT\b/, "ChatGPT"],
    [/\bCLAUDE AI\b|\bANTHROPIC\b/, "Claude"],
    [/\bCANVA\b/, "Canva"],
    [/\bDROPBOX\b/, "Dropbox"],
    [/\bUBER ONE\b/, "Uber One"],
    [/\bIFOOD CLUB\b|\bIFOOD CLUBE\b/, "iFood Clube"],
    [/\bMELI PLUS\b|\bMERCADO LIVRE NIVEL\b/, "Meli+"],
    [/\bSMART ?FIT\b|\bBLUEFIT\b|\bBODYTECH\b|\bTOTALPASS\b|\bGYMPASS\b|\bWELLHUB\b/, "Academia"],
    [/\bDUOLINGO\b/, "Duolingo"],
    [/\bLINKEDIN\b/, "LinkedIn Premium"],
    [/\bTINDER\b|\bBUMBLE\b/, "App de namoro"],
  ];

  // Categorias: [padrão, categoria]. O primeiro que casar vence (mais específico antes).
  const DICIONARIO = [
    [/\bIOF\b|\bANUIDADE\b|\bJUROS\b|\bMULTA\b|\bENCARGO|\bTARIFA\b|\bSEGURO CARTAO\b|\bPROTECAO\b|\bAVAL EMERG|\bSAQUE\b|\bREPASSE DE IOF\b/, "Tarifas e juros"],
    [/\bIFOOD\b|\bRAPPI\b|\bZE DELIVERY\b|\bRESTAURANTE|\bLANCHONETE|\bPADARIA|\bPANIFICADORA|\bPIZZ|\bBURGER|\bMC ?DONALDS\b|\bMCDONALD|\bBK\b|\bSUBWAY\b|\bOUTBACK\b|\bSTARBUCKS\b|\bCAFE\b|\bCAFETERIA|\bBAR\b|\bCHURRASC|\bSUSHI|\bACAI|\bSORVET|\bCONFEITARIA|\bHABIBS\b|\bSPOLETO\b|\bGIRAFFAS\b|\bCOCO BAMBU\b|\bMADERO\b/, "Alimentação"],
    [/\bMERCADO LIVRE\b|\bMERCADOLIVRE\b|\bMERCADOPAGO\b|\bSHOPEE\b|\bAMAZON\b|\bAMZN\b|\bMAGALU\b|\bMAGAZINE LUIZA\b|\bAMERICANAS\b|\bSHEIN\b|\bALIEXPRESS\b|\bTEMU\b|\bCASAS BAHIA\b|\bRENNER\b|\bRIACHUELO\b|\bC A\b|\bCEA\b|\bZARA\b|\bHERING\b|\bDECATHLON\b|\bCENTAURO\b|\bNETSHOES\b|\bKABUM\b|\bFAST SHOP\b|\bPONTO FRIO\b|\bLOJAS\b|\bMODA\b|\bCALCADOS\b|\bTENIS\b|\bELETRO|\bCELULAR|\bNOTEBOOK|\bINFORMATICA\b|\bGELADEIRA|\bIMPORTADOS\b/, "Compras"],
    [/\bSUPERMERC|\bMERCADO\b|\bMERCEARIA\b|\bATACADAO\b|\bATACAD|\bASSAI\b|\bCARREFOUR\b|\bPAO DE ACUCAR\b|\bEXTRA\b|\bZAFFARI\b|\bANGELONI\b|\bGIASSI\b|\bCONDOR\b|\bSAVEGNAGO\b|\bGUANABARA\b|\bSONDA\b|\bHORTIFRUTI\b|\bSACOLAO\b|\bACOUGUE\b|\bOXXO\b|\bMINUTO PA\b/, "Mercado"],
    [/\bUBER\b|\b99 ?APP\b|\b99 ?POP\b|\b99 ?TAXI\b|\b99FOOD\b|\bCABIFY\b|\bPOSTO\b|\bSHELL\b|\bIPIRANGA\b|\bPETROBRAS\b|\bBR MANIA\b|\bCOMBUST|\bESTAPAR\b|\bESTACIONAMENTO\b|\bZONA AZUL\b|\bSEM PARAR\b|\bCONECTCAR\b|\bVELOE\b|\bPEDAGIO\b|\bMETRO\b|\bBILHETE UNICO\b|\bAUTO PECAS\b|\bOFICINA\b|\bLOCALIZA\b|\bMOVIDA\b|\bUNIDAS\b/, "Transporte"],
    [/\bDROGA|\bFARMA|\bRAIA\b|\bDROGASIL\b|\bPANVEL\b|\bPAGUE MENOS\b|\bHOSPITAL\b|\bCLINICA\b|\bLABORATORIO\b|\bLAB\b|\bUNIMED\b|\bODONTO|\bDENTIST|\bMEDIC|\bSAUDE\b|\bOTICA\b|\bPSICOLOG/, "Saúde"],
    [/\bMOVEIS\b|\bMOBILIA|\bCOLCHO|\bLEROY\b|\bTELHA NORTE\b|\bTOK ?STOK\b|\bCAMICADO\b|\bMADEIRA ?MADEIRA\b|\bENEL\b|\bCEMIG\b|\bCOPEL\b|\bCELESC\b|\bLIGHT\b|\bSABESP\b|\bCOMGAS\b|\bCLARO\b|\bVIVO\b|\bTIM\b|\bOI\b|\bNET\b|\bINTERNET\b|\bCONDOMINIO\b|\bALUGUEL\b|\bMATERIAIS? DE CONSTRUCAO\b|\bFERRAGENS\b/, "Casa e contas"],
    [/\bCINEMA|\bCINEMARK\b|\bINGRESSO|\bSYMPLA\b|\bEVENTIM\b|\bTEATRO\b|\bSHOW\b|\bAIRBNB\b|\bBOOKING\b|\bHOTEL|\bPOUSADA\b|\bDECOLAR\b|\bLATAM\b|\bGOL LINHAS\b|\bGOL\b|\bAZUL\b|\bSMILES\b|\bCVC\b|\bSTEAM\b|\bNINTENDO\b|\bEPIC GAMES\b|\bPARQUE\b/, "Lazer e viagem"],
    [/\bUDEMY\b|\bALURA\b|\bCOURSERA\b|\bHOTMART\b|\bESCOLA\b|\bCOLEGIO\b|\bFACULDADE\b|\bUNIVERSIDADE\b|\bCURSO\b|\bLIVRARIA|\bSARAIVA\b|\bPAPELARIA\b|\bKALUNGA\b/, "Educação"],
    [/\bPETZ\b|\bCOBASI\b|\bPET\b|\bPETSHOP\b|\bVETERINAR|\bAGROPECUARIA\b/, "Pets"],
    [/\bSALAO\b|\bBARBEARIA\b|\bCABELEIREIR|\bBOTICARIO\b|\bNATURA\b|\bSEPHORA\b|\bESTETICA\b|\bMANICURE\b|\bPERFUMARIA\b|\bBELEZA\b/, "Beleza"],
  ];

  // Chave da loja para guardar correção: sem números, sem parcela, sem símbolos.
  function chaveLoja(descricao) {
    return U.normalizar(descricao)
      .replace(/\bPARC(ELA)?\b.*$/, "")
      .replace(/\d+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 28);
  }

  /** Nome da assinatura conhecida na descrição ("Netflix"), ou null. */
  function assinaturaDe(descricao) {
    const n = U.normalizar(descricao);
    for (const [re, nome] of ASSINATURAS) if (re.test(n)) return nome;
    return null;
  }

  /** Categoria pelo dicionário de lojas, ou null se nenhuma casar. */
  function categoriaDe(descricao) {
    const n = U.normalizar(descricao);
    if (assinaturaDe(descricao)) return "Assinaturas";
    for (const [re, cat] of DICIONARIO) if (re.test(n)) return cat;
    return null;
  }

  /**
   * Põe categoria em cada transação. Ordem: correção da pessoa, categoria impressa pelo banco, dicionário, "Outros".
   * @param {object[]} transacoes
   * @param {Object<string, string>} [correcoes] { chaveDaLoja: categoria }, de lerCorrecoes
   * @returns {object[]} cópias com .categoria, .chave e .origemCategoria ("correcao", "banco", "dicionario" ou "nenhuma")
   */
  function categorizar(transacoes, correcoes = {}) {
    return transacoes.map((t) => {
      const chave = chaveLoja(t.parcela ? t.parcela.loja : t.descricao);
      let categoria = correcoes && Object.hasOwn(correcoes, chave) ? correcoes[chave] : null;
      let origem = categoria ? "correcao" : "dicionario";
      // A categoria que o banco imprime (Itaú) vem depois da correção da pessoa e antes do dicionário.
      if (!categoria && CATEGORIAS.includes(t.categoriaBanco)) { categoria = t.categoriaBanco; origem = "banco"; }
      if (!categoria) categoria = categoriaDe(t.descricao);
      if (!categoria) { categoria = "Outros"; origem = "nenhuma"; }
      return Object.assign({}, t, { chave, categoria, origemCategoria: origem });
    });
  }

  /** Assinaturas conhecidas entre as compras da fatura atual, sem parcela: { lista, mensal, anual }. */
  function acharAssinaturas(transacoes) {
    const candidatas = transacoes.filter((t) => t.tipo === "compra" && t.secao === "atual" && !t.parcela);
    const lista = [...U.agrupar(candidatas, (t) => assinaturaDe(t.descricao))]
      .filter(([nome]) => nome)
      .map(([nome, g]) => ({ nome, mensal: U.centavos(g.reduce((s, t) => s + t.valor, 0)) }))
      .map((g) => Object.assign(g, { anual: U.centavos(g.mensal * 12) }))
      .sort((a, b) => b.mensal - a.mensal);
    const mensal = U.centavos(lista.reduce((s, g) => s + g.mensal, 0));
    return { lista, mensal, anual: U.centavos(mensal * 12) };
  }

  // Corrigir: guarda no navegador. Sem localStorage (aba anônima, Node), fica só na memória.
  const CHAVE_STORAGE = "raiox.correcoes.v1";
  /**
   * Lê as correções guardadas no navegador. Só aceita objeto simples { texto: categoria conhecida };
   * o resto (JSON estragado ou mexido à mão) é ignorado. Sem armazenamento: nenhuma correção.
   * @param {Storage|null} armazem
   */
  function lerCorrecoes(armazem) {
    const limpas = Object.create(null);
    let dados;
    try {
      const s = armazem && armazem.getItem(CHAVE_STORAGE);
      dados = s ? JSON.parse(s) : null;
    } catch (_) {
      return limpas;
    }
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) return limpas;
    const proto = Object.getPrototypeOf(dados);
    if (proto !== Object.prototype && proto !== null) return limpas;
    for (const chave of Object.keys(dados)) {
      const valor = dados[chave];
      if (chave === "__proto__" || typeof valor !== "string" || !CATEGORIAS.includes(valor)) continue;
      limpas[chave] = valor;
    }
    return limpas;
  }
  /** Guarda a categoria escolhida para a loja e devolve o novo conjunto de correções (categoria vazia apaga). */
  function salvarCorrecao(armazem, correcoes, chave, categoria) {
    const nova = Object.assign(Object.create(null), correcoes);
    if (categoria) nova[chave] = categoria;
    else delete nova[chave];
    try {
      if (armazem) armazem.setItem(CHAVE_STORAGE, JSON.stringify(nova));
    } catch (_) { /* sem armazenamento: a correção vale só nesta aba */ }
    return nova;
  }
  /** Apaga todas as correções guardadas neste navegador e devolve o conjunto vazio. */
  function apagarCorrecoes(armazem) {
    try { if (armazem) armazem.removeItem(CHAVE_STORAGE); } catch (_) { /* sem armazenamento: nada guardado */ }
    return Object.create(null);
  }

  const api = { CATEGORIAS, chaveLoja, categoriaDe, assinaturaDe, categorizar, acharAssinaturas, lerCorrecoes, salvarCorrecao, apagarCorrecoes };
  if (emNode) module.exports = api;
  else (raiz.RaioX = raiz.RaioX || {}).categorias = api;
})(globalThis);
