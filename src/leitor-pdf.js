// Lê o PDF no navegador com o pdf.js copiado em vendor/ (sem CDN, sem rede).
// Em http(s) o pdf.js roda no worker dele (outro thread: a tela não trava). Em file:// o navegador
// não abre worker de arquivo local, então ele roda na própria página ("fake worker").
(function (raiz) {
  "use strict";
  const R = raiz.RaioX;

  /**
   * Diz se os bytes parecem um PDF: "%PDF" nos primeiros 1024 bytes.
   * @param {Uint8Array} bytes
   * @returns {boolean}
   */
  function ehPDF(bytes) {
    const n = Math.min(bytes.length - 4, 1024);
    for (let i = 0; i <= n; i++) {
      if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46) return true;
    }
    return false;
  }

  // Teto: fatura de cartão tem poucas páginas; PDF enorme trava a aba e não é fatura.
  const LIMITE_BYTES = 15 * 1024 * 1024;
  const LIMITE_PAGINAS = 40;
  // Cronômetro: fatura abre em menos de 1 s; PDF montado para travar (bomba de compressão) é parado.
  const LIMITE_MS = 8000;
  const MUITO_GRANDE = "Este PDF passa de 15 MB. Uma fatura de cartão é bem menor: confira se escolheu o arquivo certo.";

  // Erros com nome próprio: a tela (src/app.js) escolhe a mensagem pelo nome.
  function erroNomeado(nome, mensagem) {
    const e = new Error(mensagem);
    e.name = nome;
    return e;
  }
  const erroLimite = (mensagem) => erroNomeado("LimiteExcedido", mensagem);
  const erroCancelada = () => erroNomeado("LeituraCancelada", "Leitura cancelada.");

  /**
   * Lê os bytes do arquivo escolhido. O grande demais é recusado antes de ser carregado na memória.
   * @param {Blob} arquivo o File do campo ou do arrastar
   * @returns {Promise<Uint8Array>}
   */
  async function lerBytes(arquivo) {
    if (arquivo.size > LIMITE_BYTES) throw erroLimite(MUITO_GRANDE);
    return new Uint8Array(await arquivo.arrayBuffer());
  }

  const WORKER = "vendor/pdfjs/pdf.worker.min.js";
  const NAO_CARREGOU = "O leitor de PDF não carregou. Baixe a pasta inteira, não só o index.html.";
  function prepararWorker(lib) {
    const protocolo = raiz.location && raiz.location.protocol;
    if (!protocolo || raiz.pdfjsWorker) return null; // Node (testes) ou já carregado
    if (/^https?:$/.test(protocolo)) { lib.GlobalWorkerOptions.workerSrc = WORKER; return null; }
    return new Promise((ok, falha) => { // file://: carrega o worker na própria página
      const s = document.createElement("script");
      s.src = WORKER;
      s.onload = ok;
      s.onerror = () => falha(new Error(NAO_CARREGOU));
      document.head.appendChild(s);
    });
  }

  /**
   * Abre o PDF e devolve o texto de todas as páginas, já juntado em linhas (src/linhas.js).
   * Erros: LimiteExcedido (tamanho, páginas ou tempo), LeituraCancelada (senha cancelada ou leitura
   * nova), PasswordException (do pdf.js) e os de PDF danificado.
   * @param {Uint8Array} bytes
   * @param {(errou: boolean) => Promise<string|null>} pedirSenha null = a pessoa desistiu
   * @param {AbortSignal} [sinal] abortar destrói esta leitura (uma leitura nova descarta a anterior)
   * @returns {Promise<{linhas: {texto: string, partes: {x: number, i: number}[]}[], paginas: number}>}
   */
  async function lerPDF(bytes, pedirSenha, sinal) {
    const lib = raiz.pdfjsLib;
    if (!lib) throw new Error(NAO_CARREGOU);
    if (bytes.length > LIMITE_BYTES) throw erroLimite(MUITO_GRANDE);
    await prepararWorker(lib);
    if (sinal && sinal.aborted) throw erroCancelada();
    // Worker próprio: no corte, worker.destroy() mata o thread na hora (tarefa.destroy() esperaria ele).
    const worker = lib.PDFWorker ? new lib.PDFWorker() : null;
    const tarefa = lib.getDocument({
      data: bytes,
      worker,
      isEvalSupported: false,
      disableFontFace: true,
      disableAutoFetch: true,
      disableStream: true,
      verbosity: 0,
    });
    // "parada" rejeita quando a leitura é cortada de fora (cronômetro, leitura nova, senha cancelada).
    let parar, relogio = null, leitor = null, parado = false;
    const parada = new Promise((_, rejeitar) => { parar = rejeitar; });
    parada.catch(() => {}); // quem trata o erro é o Promise.race lá embaixo; isto só evita o aviso de rejeição solta
    // QA-022: cancelar o leitor do texto solta o que já chegou do worker (senão fica preso na página).
    const fechar = () => {
      parado = true;
      if (leitor) leitor.cancel().catch(() => {}); // já fechado: nada a soltar
      tarefa.destroy();
      if (worker) worker.destroy();
    };
    const desistir = (erro) => { parar(erro); fechar(); };
    const armar = () => {
      relogio = setTimeout(() => desistir(erroLimite(`Este PDF levou mais de ${LIMITE_MS / 1000} segundos para abrir e a leitura foi parada. Uma fatura de cartão abre em menos de um segundo: confira se escolheu o arquivo certo.`)), LIMITE_MS);
    };
    const desarmar = () => clearTimeout(relogio);
    if (sinal) sinal.addEventListener("abort", () => desistir(erroCancelada()), { once: true });
    tarefa.onPassword = (atualizar, motivo) => {
      desarmar(); // o tempo de digitar a senha não conta
      pedirSenha(motivo === lib.PasswordResponses.INCORRECT_PASSWORD).then((senha) => {
        // Cancelou: destruir a tarefa não termina a promessa dela, então a leitura termina aqui.
        if (senha === null) desistir(erroCancelada());
        else { armar(); atualizar(senha); }
      });
    };
    async function textoDaPagina(pagina) {
      leitor = pagina.streamTextContent().getReader();
      const itens = [];
      for (;;) {
        const { value, done } = await leitor.read();
        if (done || parado) break;
        for (const item of value.items) itens.push(item);
      }
      leitor = null;
      if (parado) throw erroCancelada();
      return itens;
    }
    async function ler() {
      const doc = await tarefa.promise;
      if (doc.numPages > LIMITE_PAGINAS) {
        throw erroLimite(`Este PDF tem ${doc.numPages} páginas, acima do limite de ${LIMITE_PAGINAS}. Uma fatura de cartão costuma ter poucas: confira se escolheu o arquivo certo.`);
      }
      const linhas = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const pagina = await doc.getPage(p);
        for (const l of R.linhas.agruparLinhas(await textoDaPagina(pagina))) linhas.push(l);
        pagina.cleanup();
      }
      return { linhas, paginas: doc.numPages };
    }
    armar();
    try {
      return await Promise.race([ler(), parada]);
    } finally {
      desarmar();
      fechar();
    }
  }

  (raiz.RaioX = raiz.RaioX || {}).leitorPdf = { ehPDF, lerBytes, lerPDF, LIMITE_BYTES, LIMITE_PAGINAS, LIMITE_MS };
})(globalThis);
