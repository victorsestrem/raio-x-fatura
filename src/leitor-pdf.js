// Lê o PDF no navegador com o pdf.js copiado em vendor/ (sem CDN, sem rede).
// Em http(s) o pdf.js roda no worker dele (outro thread: a tela não trava). Em file:// o navegador
// não abre worker de arquivo local, então ele roda na própria página ("fake worker").
(function (raiz) {
  "use strict";
  const R = raiz.RaioX;

  function ehPDF(bytes) {
    // "%PDF" nos primeiros 1024 bytes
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
  function erroLimite(mensagem) {
    const e = new Error(mensagem);
    e.name = "LimiteExcedido";
    return e;
  }
  function conferirTamanho(bytes) {
    if (bytes.length > LIMITE_BYTES) {
      throw erroLimite("Este PDF passa de 15 MB. Uma fatura de cartão é bem menor: confira se escolheu o arquivo certo.");
    }
  }
  function conferirPaginas(numPages) {
    if (numPages > LIMITE_PAGINAS) {
      throw erroLimite(`Este PDF tem ${numPages} páginas, acima do limite de ${LIMITE_PAGINAS}. Uma fatura de cartão costuma ter poucas: confira se escolheu o arquivo certo.`);
    }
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

  // bytes: Uint8Array. pedirSenha(errou: boolean) -> Promise<string|null> (null = desistiu)
  // sinal (opcional): AbortSignal; abortar destrói esta leitura (uma leitura nova descarta a anterior).
  async function lerPDF(bytes, pedirSenha, sinal) {
    const lib = raiz.pdfjsLib;
    if (!lib) throw new Error(NAO_CARREGOU);
    conferirTamanho(bytes);
    await prepararWorker(lib);
    if (sinal && sinal.aborted) throw new Error("Leitura cancelada.");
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
    let parar, relogio = null;
    const parada = new Promise((_, rejeitar) => { parar = rejeitar; });
    parada.catch(() => {});
    const fechar = () => { tarefa.destroy(); if (worker) worker.destroy(); };
    const desistir = (erro) => { parar(erro); fechar(); };
    const armar = () => {
      relogio = setTimeout(() => desistir(erroLimite(`Este PDF levou mais de ${LIMITE_MS / 1000} segundos para abrir e a leitura foi parada. Uma fatura de cartão abre em menos de um segundo: confira se escolheu o arquivo certo.`)), LIMITE_MS);
    };
    const desarmar = () => clearTimeout(relogio);
    if (sinal) sinal.addEventListener("abort", () => desistir(new Error("Leitura cancelada.")), { once: true });
    tarefa.onPassword = (atualizar, motivo) => {
      desarmar(); // o tempo de digitar a senha não conta
      pedirSenha(motivo === lib.PasswordResponses.INCORRECT_PASSWORD).then((senha) => {
        if (senha === null) fechar();
        else { armar(); atualizar(senha); }
      });
    };
    async function ler() {
      const doc = await tarefa.promise;
      conferirPaginas(doc.numPages);
      const linhas = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const pagina = await doc.getPage(p);
        const conteudo = await pagina.getTextContent();
        for (const l of R.linhas.agruparLinhas(conteudo.items, p)) linhas.push(l);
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

  (raiz.RaioX = raiz.RaioX || {}).leitorPdf = { ehPDF, lerPDF, LIMITE_BYTES, LIMITE_PAGINAS, LIMITE_MS };
})(globalThis);
