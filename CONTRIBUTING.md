# Como contribuir

Obrigado pela ajuda! O Raio-X é uma página estática: HTML, CSS e JavaScript puro, sem build e sem
dependência. Este guia é curto de propósito. O mapa dos arquivos está no
[README](README.md#como-o-código-está-organizado).

## A regra que vem antes de todas

**Nunca envie fatura real**, nem print com dado real: nem em issue, nem em pull request, nem como
teste. Isso vale para a sua fatura e para a de qualquer pessoa. Use só dados inventados: lojas,
nomes e valores que não existem. O `.gitignore` já bloqueia `*.pdf` fora de [`exemplos/`](exemplos/).

Achou uma falha de segurança? Não abra issue: siga o [`SECURITY.md`](SECURITY.md) e avise em particular.

## Rodar no seu computador

Precisa só de um [Node.js](https://nodejs.org/) recente (testado no 24) para os testes e de qualquer
servidor estático para ver a página.

```bash
git clone https://github.com/victorsestrem/raio-x-fatura.git
cd raio-x-fatura
python3 -m http.server 8743 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8743/` e arraste um PDF de [`exemplos/`](exemplos/). Abrir o `index.html`
com dois cliques também funciona (o pdf.js roda na própria página em `file://`).

## Testar

```bash
node --test tests/*.test.js
```

Sem `npm install`. Os testes leem linhas inventadas de cada banco e os PDFs de `exemplos/` de ponta
a ponta. O GitHub roda os mesmos testes em todo pull request, junto com a conferência do pdf.js
(`shasum -a 256 -c SHA256SUMS` em `vendor/pdfjs/`).

Achou um bug? Escreva primeiro o teste que falha, depois a correção.

## Adicionar um banco novo

1. **Descreva o formato com dados inventados:** como aparece a linha de compra, a parcela, o
   crédito, o vencimento e a seção de próximas faturas.
2. **Detecte o banco** em `detectarBanco` ([`src/bancos.js`](src/bancos.js)) e dê o nome dele em
   `NOME_DO_BANCO`.
3. **Escreva o leitor de linha** em `LEITORES`. Para "uma transação por linha", `porLinha` com um
   padrão de grupos nomeados (`dia`, `mes`, `ano`, `descricao`, `credito`, `valor`) costuma bastar.
   Ligue o leitor ao banco em `LEITOR_DO_BANCO`.
4. **Parcela num formato novo?** Acrescente o padrão em `PADROES`
   ([`src/parcelas.js`](src/parcelas.js)), com um exemplo no comentário do topo.
5. **Teste com linhas inventadas** em [`tests/bancos.test.js`](tests/bancos.test.js), no mesmo
   estilo dos bancos que já estão lá.
6. **PDF de exemplo (opcional):** acrescente uma função em
   [`ferramentas/gerar-exemplos.mjs`](ferramentas/gerar-exemplos.mjs), rode
   `node ferramentas/gerar-exemplos.mjs` e um teste em [`tests/exemplos.test.js`](tests/exemplos.test.js).
7. Atualize a tabela "Bancos suportados" do [README](README.md) e do [README.en](README.en.md).

## Regras do código

- **A fatura nunca sai do navegador.** Nada de `fetch`, XHR, WebSocket ou script de outro site. A
  política de segurança do `index.html` (`connect-src 'none'`) é a segunda trava; ela não muda.
- **Texto da fatura entra na página só por `textContent`.** `innerHTML`, `eval` e parecidos são
  proibidos em `src/`; o teste [`tests/sem-html.test.js`](tests/sem-html.test.js) confere.
- **Leitura por regras, sem IA.** Parcela, assinatura e categoria saem de padrões escritos no código.
- **Visual:** o [`estilo.css`](estilo.css) segue uma ordem só (tokens → base → peças → seções →
  estados → telas). Mudança para uma tela menor vai no bloco `@media` do fim, não numa regra por cima.
  O CSS muda o layout por dois atributos: `data-tema` no `<html>` e `data-estado` no `.app`.
- **Textos da tela em português.** README em português e em inglês.
- **Estilo dos arquivos:** o do [`.editorconfig`](.editorconfig) (2 espaços, UTF-8, LF).

## Pull request

Descreva o que mudou e como você testou. Se mexeu na tela, junte um print feito com uma fatura de
[`exemplos/`](exemplos/), nunca com uma real.
