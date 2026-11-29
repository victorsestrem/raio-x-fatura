// Lê o PDF no navegador com o pdf.js copiado em vendor/ (sem CDN, sem rede).
// O worker do pdf.js roda na própria página ("fake worker"), o que funciona também em file://.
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

  // bytes: Uint8Array. pedirSenha(errou: boolean) -> Promise<string|null> (null = desistiu)
  async function lerPDF(bytes, pedirSenha) {
    const lib = raiz.pdfjsLib;
    if (!lib) throw new Error("O leitor de PDF não carregou. Baixe a pasta inteira, não só o index.html.");
    conferirTamanho(bytes);
    const tarefa = lib.getDocument({
      data: bytes,
      isEvalSupported: false,
      disableFontFace: true,
      disableAutoFetch: true,
      disableStream: true,
      verbosity: 0,
    });
    tarefa.onPassword = (atualizar, motivo) => {
      pedirSenha(motivo === lib.PasswordResponses.INCORRECT_PASSWORD).then((senha) => {
        if (senha === null) tarefa.destroy();
        else atualizar(senha);
      });
    };
    try {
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
    } finally {
      tarefa.destroy();
    }
  }

  (raiz.RaioX = raiz.RaioX || {}).leitorPdf = { ehPDF, lerPDF, LIMITE_BYTES, LIMITE_PAGINAS };
})(globalThis);
