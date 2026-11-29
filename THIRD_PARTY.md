# Third-party software · Software de terceiros

## pdf.js

- **What / O quê:** PDF reader by Mozilla, version 6.5.438 (legacy build) ·
  leitor de PDF da Mozilla, versão 6.5.438 (build legacy).
- **Where / Onde:** [`vendor/pdfjs/pdf.min.js`](vendor/pdfjs/pdf.min.js),
  [`vendor/pdfjs/pdf.worker.min.js`](vendor/pdfjs/pdf.worker.min.js).
- **License / Licença:** Apache License 2.0 — full text in
  [`vendor/pdfjs/LICENSE`](vendor/pdfjs/LICENSE). Copyright Mozilla Foundation.
- **Source / Fonte:** <https://github.com/mozilla/pdf.js> · npm package `pdfjs-dist@6.5.438`.
- **Changes / Mudanças:** the ES module files were converted once into classic scripts by
  [`ferramentas/preparar-pdfjs.mjs`](ferramentas/preparar-pdfjs.mjs), so the page also works from
  `file://`. Each changed file says so in its first line, and the original license header is kept.
  Os arquivos de módulo ES foram convertidos uma vez em script clássico pelo
  `ferramentas/preparar-pdfjs.mjs`, para a página funcionar também em `file://`. Cada arquivo
  alterado diz isso na primeira linha, e o cabeçalho de licença original foi mantido.

Apache-2.0 code can be shipped inside an MIT project as long as its license and notices travel with
it, as above.
Código Apache-2.0 pode ir dentro de um projeto MIT desde que a licença e os avisos dele vão juntos,
como acima.
