# Segurança

**Português** · [English summary](#english-summary)

O Raio-X da Fatura promete uma coisa acima de tudo: **a fatura não sai do navegador**. Se você
achou um jeito de quebrar essa promessa, ou qualquer outra falha de segurança, avise em particular
antes de contar em público.

## Como avisar

1. Use o botão **"Report a vulnerability"** na aba
   [Security](https://github.com/victorsestrem/raio-x-fatura/security) do repositório. O aviso fica
   visível só para você e para quem cuida do projeto.
2. Se o botão não aparecer, abra uma [issue](https://github.com/victorsestrem/raio-x-fatura/issues)
   só pedindo um canal privado, **sem detalhes da falha**.

Mande o passo a passo para reproduzir e, se precisar de um PDF, um PDF **inventado**. Nunca mande
fatura real, sua ou de outra pessoa. Quem cuida do projeto responde assim que puder.

## O que está no escopo

- Qualquer jeito de dado da fatura sair da aba: pedido de rede, link, formulário, worker, cache.
- Texto do PDF que vira código na página (HTML ou script).
- PDF que trava a aba além do corte de 8 segundos que o [README](README.md) promete.
- Falha na política de segurança (CSP) do `index.html` ou no pdf.js copiado em `vendor/pdfjs/`
  (confira o hash pelo `vendor/pdfjs/SHA256SUMS`).

## Fora do escopo

- Extensão do navegador, computador infectado ou alguém com acesso ao seu aparelho: eles veem
  tudo o que está na tela, de qualquer site.
- O GitHub Pages em si (o servidor que entrega a página) e o pdf.js original: avise o GitHub ou a
  Mozilla.
- Leitura errada de uma fatura (valor, parcela, categoria): é bug comum, vale uma
  [issue](https://github.com/victorsestrem/raio-x-fatura/issues) com dados inventados.

## English summary

Found a security problem, especially one that lets bill data leave the browser tab? Report it
privately with **"Report a vulnerability"** in the repository's
[Security](https://github.com/victorsestrem/raio-x-fatura/security) tab. If the button is missing,
open an issue asking for a private channel, with no details of the flaw. Include steps to reproduce
and only made-up PDFs, never a real bill. In scope: data leaving the tab, PDF text turning into code,
PDFs that freeze the tab past the 8-second cutoff, and the page's CSP or the bundled pdf.js. Out of
scope: browser extensions or compromised devices, GitHub Pages itself, and wrong readings of a bill
(open a regular issue).
