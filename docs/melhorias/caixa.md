# Caixa de melhorias

_(vazia)_

## [feita] Limitar tamanho do arquivo e nº de páginas antes de ler o PDF
- **Feita em:** 2026-11-29 · `df5705e`
- **Notada em:** 2026-11-28 · origem: motor
- **O que:** Em src/app.js:81 o arquivo inteiro vai para arrayBuffer sem teto de tamanho. Em src/leitor-pdf.js:37 o laço lê todas as `doc.numPages`, e `linhas.concat` (linha 40) copia o array a cada página. Rejeitar arquivos acima de cerca de 15 MB e PDFs com mais de cerca de 40 páginas, com mensagem clara. Trocar o `concat` por `push(...)` ou por um array acumulado.
- **Por quê:** Hoje um PDF enorme ou malicioso trava a aba, porque o pdf.js roda no thread principal (fake worker). Uma fatura real tem poucas páginas. O limite evita travamento e uso excessivo de memória. O `concat` em laço também deixa de ser quadrático.
- **Esforço:** P

## [feita] Validar correções do localStorage contra CATEGORIAS e usar mapa sem protótipo
- **Feita em:** 2026-11-29 · `63e85de`
- **Notada em:** 2026-11-28 · origem: motor
- **O que:** `lerCorrecoes` em src/categorias.js:114-121 devolve qualquer JSON do localStorage sem checar nada. `categorizar` (linha 85) lê `correcoes[chave]` e aceita qualquer valor como categoria. Filtrar para só aceitar objeto simples, com chaves string e valores presentes em `CATEGORIAS`. Montar o resultado em `Object.create(null)` e consultar com `Object.hasOwn`. Cobrir com teste em tests/.
- **Por quê:** O localStorage é uma entrada não confiável: pode estar corrompido, vir de versão antiga ou ser adulterado por extensão. Um valor inválido vira categoria fantasma em `somarCategorias` (src/analise.js:43). Isso quebra as barras e o `percentualCategorizado`, e o `<select>` fica sem opção marcada. Um JSON que não seja objeto, como `[]` ou `"x"`, passa hoje pelo `JSON.parse`.
- **Esforço:** P

## [proposta] Unificar a regex de tarifas duplicada em analise.js e categorias.js
- **Notada em:** 2026-11-28 · origem: motor
- **O que:** A regex `TARIFA` em src/analise.js:10 e a primeira entrada de `DICIONARIO` em src/categorias.js:45 são cópias que já divergiram. A de analise.js casa `\\bSEGURO\\b` sozinho. A de categorias.js só casa `SEGURO CARTAO` e também inclui `REPASSE DE IOF`. Exportar uma única `ehTarifa(descricao)` em categorias.js e usá-la nos dois lugares. Adicionar teste com 'SEGURO PRESTAMISTA' e 'SEGURO VIAGEM'.
- **Por quê:** Hoje uma compra de seguro aparece em 'Cobranças estranhas' e em 'Onde cortar' como tarifa, mas fica categorizada como outra coisa (ou 'Outros') nas barras de categoria. Os números do relatório se contradizem. Com fonte única, uma correção de regra vale nos dois lugares.
- **Esforço:** P

## [proposta] Apagar dados da fatura do DOM e da memória ao clicar em 'Ler outra fatura'
- **Notada em:** 2026-11-28 · origem: motor
- **O que:** O handler de `#outra` em src/app.js:240-246 zera `linhasAtuais` e põe `hidden` no `#resultado`. As tabelas (`#compras`, `#parcelas`, `#estranhas`, `#resumo`) continuam no DOM com descrições e valores, e o title das colunas de `#curva` também. Chamar `limpar()` em todos os contêineres do resultado nesse handler. Fazer o mesmo em `abrirArquivo` (linha 77) antes de ler um novo PDF. Se a leitura falhar, o resultado da fatura anterior não deve ficar escondido no DOM.
- **Por quê:** O produto promete que 'sua fatura não sai deste navegador'. Dados financeiros escondidos com `hidden` continuam acessíveis a extensões, ao 'Salvar como' e ao inspetor, e em computador compartilhado ficam visíveis até recarregar a página. Limpar o DOM cumpre a promessa de privacidade sem custo.
- **Esforço:** P

## [proposta] CI com testes e checagem de hash do pdf.js em vendor/
- **Notada em:** 2026-11-28 · origem: motor
- **O que:** Em .github/ só existe pull_request_template.md, sem workflow, e na raiz não há package.json. Criar `.github/workflows/testes.yml` que roda os tests/*.test.js com `node --test` em cada PR. Registrar o SHA-256 de vendor/pdfjs/pdf.min.js e de pdf.worker.min.js num arquivo `vendor/pdfjs/SHA256SUMS`, com a versão e a origem. Adicionar um teste que recalcula o hash e falha se o arquivo mudar. Fixar as actions por SHA.
- **Por quê:** O pdf.js minificado é o único código de terceiros e roda com os bytes do PDF do usuário. Se alguém trocar o arquivo, ou se ele corromper no download, ninguém percebe hoje. O hash torna a mudança visível no PR. Sem CI, os testes de parser por banco (tests/bancos.test.js, tests/exemplos.test.js) só rodam se alguém lembrar, e um PR pode quebrar um banco sem aviso. O custo é zero, porque o GitHub Actions é grátis em repositório público.
- **Esforço:** M
