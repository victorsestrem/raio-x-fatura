# Pesquisa antes do protótipo — Raio-X da Fatura

> Feita em **26/11/2026** (todas as fontes acessadas nesta data, salvo aviso). Pedido da Control
> "Raio-X Fatura | Control - 1.0.1", a partir do brief de 26/11/2026 20:34
> (`slabs-hq/docs/produtos/raio-x-fatura/BRIEF.md`).
>
> Regra de leitura: cada afirmação traz o link de onde veio. O que não teve fonte está marcado
> **⚠️ não conferido**. Palpite meu aparece como **⚠️ chute**. Nada aqui foi testado rodando:
> é leitura de documentação, de páginas oficiais e do código de projetos abertos no GitHub.
> Nenhuma fatura real foi aberta.

---

## 1. Concorrentes

**Critério:** ferramentas que leem fatura ou extrato de cartão e mostram parcelas, assinaturas ou
categorias. Brasil primeiro, depois fora.

### 1.1 Brasil

| # | Nome | Preço | Para onde vão os dados | Aberto? | O que faz e o Raio-X não faria |
|---|---|---|---|---|---|
| 1 | [Organizze](https://organizze.com.br/planos) | Manual R$ 39/mês · Conectado R$ 49 · Conectado Plus R$ 79 (anual sai mais barato; promoção de Black Friday até 27/11) | Servidor dele; Open Finance a partir do plano Conectado | Não | Vários meses, limite por categoria, conexão com o banco. A página de planos não fala em importar PDF |
| 2 | [Mobills](https://www.mobills.com.br/planos) | Premium R$ 99,90/ano | Servidor dele; sincroniza com bancos | Não | Orçamento mensal, alertas, integração automática. Não cita PDF nem parcelas |
| 3 | [Minhas Economias](https://apps.apple.com/br/app/minhas-economias/id520869873) | Grátis com compras no app | ⚠️ não conferido | Não | Controle de cartões e faturas ao longo do tempo. Importar PDF: ⚠️ não conferido |
| 4 | [Meu Dinheiro Web](https://docs.meudinheiroweb.com.br/lancamentos) | Grátis com compras no app; planos ⚠️ não conferidos | Servidor dele | Não | A documentação diz que importa extrato e fatura (formato ⚠️ não conferido); uso por família ou empresa pequena |
| 5 | [Pierre (CloudWalk)](https://apps.apple.com/app/id6749781755) | Grátis com compras no app | Open Finance, transações em tempo real | Não | Assistente de IA em conversa, acha assinaturas e próximas cobranças. Parcelas: ⚠️ não conferido |
| 6 | [MIL (iOS)](https://apps.apple.com/br/app/id6504925574) | Grátis | Recebe o PDF da fatura; o desenvolvedor diz que não coleta dados (a Apple não verifica) | ⚠️ não conferido | **O mais parecido**: tira os gastos do PDF, categoriza, tem limites e relatórios. Só iPhone; parcelas e assinaturas não aparecem na loja |
| 7 | [Gliber (Hotmart)](https://hotmart.com/pt-br/marketplace/produtos/hagsxd-gliber) | Pago (valor ⚠️ não conferido) | PDF ou OFX vai para uma IA pelo WhatsApp | Não | Lê a fatura, tira duplicadas e categoriza no WhatsApp |
| 8 | [C6 "converse com sua fatura"](https://canaltech.com.br/apps/c6-bank-permite-conversar-com-a-fatura-do-cartao-via-ia-entenda-como-funciona/) | Só cliente C6 | Dentro do banco | Não | Perguntas em linguagem comum sobre a fatura; lançado em 26/05/2026 |
| 9 | Apps dos bancos, ex. [Nubank](https://blog.nubank.com.br/antecipar-compras-parceladas-no-cartao/) | Grátis | Dentro do banco | Não | Antecipar e simular parcelas. Uma tela com **todas** as parcelas futuras somadas: ⚠️ não conferido |
| 10 | ChatGPT/Gemini com prompt pronto ([Serasa](https://www.serasa.com.br/blog/prompts-chatgpt-financas/), [treinamentosaf](https://treinamentosaf.com.br/como-analisar-fatura-do-cartao-de-credito-com-ia-7-prompts-prontos/)) | Grátis ou plano da IA | O PDF inteiro vai para a IA; a própria Serasa manda apagar os dados antes | Não | Resumo, assinaturas, parcelas em 12 meses, duplicadas. O resultado muda de um modelo para outro |
| 11 | [ImageToTable.ai](https://imagetotable.ai/pt/extract/nubank-fatura-screenshot) | ⚠️ não conferido | Imagem ou PDF lido por IA no servidor | Não | Separa a parcela ("2/4") em coluna e exporta para Excel/Sheets |
| 12 | [Co-Finance](https://github.com/pvinicius27/Co-Finance) (GitHub) | Grátis | Componente do Home Assistant, na casa da pessoa; tem parte em pdf.js | Código à mostra, **licença não declarada** | Lê fatura de 9 bancos (sem C6) e trava dado pessoal. Exige Home Assistant; não é página aberta |

### 1.2 Fora do Brasil

| # | Nome | Preço | Dados | Aberto? | O que faz e o Raio-X não faria |
|---|---|---|---|---|---|
| 13 | [Rocket Money](https://www.rocketmoney.com) | Grátis e Premium (valores não estão na página) | Liga a conta do banco | Não | Acha assinaturas e **cancela por você** (Premium); orçamento |
| 14 | [Copilot Money](https://copilot.money) | US$ 9/mês ou US$ 109/ano | Conecta 16 mil+ instituições | Não | Recorrentes e assinaturas; iPhone, Mac e web |
| 15 | [YNAB](https://www.ynab.com/pricing) | US$ 14,99/mês ou US$ 109/ano | Servidor; banco direto só EUA/CA/UK/UE | Não | Orçamento por envelope; importa arquivo (formatos ⚠️ não conferidos) |
| 16 | [Actual Budget](https://actualbudget.org/docs/transactions/importing/) | Grátis (doação) | ⚠️ não conferido | Sim | Importa CSV, QIF, OFX, QFX, CAMT — **não PDF** |
| 17 | [Firefly III](https://github.com/firefly-iii/firefly-iii) | Grátis, você hospeda | Seu servidor | Sim (AGPL-3.0) | Orçamento, tags, recorrentes, relatórios |

Monarch: ⚠️ não conferido.

### 1.3 No GitHub

Nenhum analisador de fatura brasileira que rode **numa página aberta, no navegador, a partir do
PDF**. O que existe são ~22 repositórios pequenos (0 a 3 estrelas), quase todos scripts Python de um
banco só, que param no CSV (busca "fatura cartão pdf" no GitHub). Lista na seção 2.3. Lá fora, os
maiores são [monopoly](https://github.com/benjamin-awd/monopoly) (438 estrelas) e
[StatementSensei](https://github.com/benjamin-awd/StatementSensei) (204), em Python, bancos de
Singapura.

### 1.4 O que só o Raio-X faria

1. Página aberta e grátis que lê o PDF **dentro do navegador**: sem servidor, sem login, sem Open Finance, sem IA obrigatória.
2. Cinco bancos brasileiros numa tela só, com foco no que a fatura esconde: parcelas que faltam, assinaturas, cobranças estranhas, onde cortar.
3. Funciona de primeira, sem app e sem prompt — ninguém precisa apagar dado antes, como a Serasa manda fazer no ChatGPT.

---

## 2. Formato do PDF por banco

**Fonte principal:** o código de parsers abertos no GitHub (o arquivo bruto de cada um foi lido),
mais páginas dos bancos. Nenhuma fatura real foi aberta.

### 2.1 Resumo

| Banco | Padrão de parcela | Texto ou imagem | Senha do PDF |
|---|---|---|---|
| Nubank | `DESCRIÇÃO - Parcela 3/10` ([Co-Finance](https://github.com/pvinicius27/Co-Finance/blob/main/custom_components/co_finance/central/faturas.py), [Koala](https://github.com/AlexandreSenpai/Koala)) | Texto ([cakira](https://github.com/cakira/extratonupdf/blob/main/src/extratonupdf/extrato.py)) | ⚠️ não conferido |
| Itaú | `03/10` solto no fim da descrição, às vezes num pedaço separado ([Co-Finance](https://github.com/pvinicius27/Co-Finance), [joaopenedo](https://github.com/joaopenedo/Fatura-Itau-PDF-to-CSV/blob/main/parser.py)) | Texto; escaneado não é aceito ([devfelipepinho](https://github.com/devfelipepinho/extrator-fatura-itau-pdf)) | ⚠️ não conferido |
| Inter | `DESCRIÇÃO (Parcela 08 de 10)` ([alfred](https://github.com/davidbarreto/alfred/blob/main/backend/app/integrations/banco_inter/fatura_parser.py), [leodegeus7](https://github.com/leodegeus7/finance-manager/blob/main/scripts/inter_credit_pdf.py)) | Texto (mesmas fontes) | **6 primeiros dígitos do CPF** ([blog do Inter](https://blog.inter.co/fatura-inter)) |
| Bradesco | `N/M` solto entre a loja e a cidade (`RAIA2349 03/03 SAO JOSE`) no layout mensal; `(03/10)` no layout do app ([cash_lens](https://github.com/heitorpolidoro/cash_lens/blob/main/lib/cash_lens/parsers/pdf_parser.ex), [Co-Finance](https://github.com/pvinicius27/Co-Finance)) | Texto (mesmas fontes) | ⚠️ não conferido (só sites de terceiros, com regras diferentes) |
| C6 | ⚠️ não conferido | ⚠️ não conferido; provavelmente texto (⚠️ chute: o app também exporta CSV e XLS) | **6 primeiros dígitos do CPF/CNPJ** ([blog do C6](https://www.c6bank.com.br/blog/como-receber-a-fatura-do-meu-cartao-do-c6-bank-em-pdf), lido no resumo da busca; a página deu 403) |

### 2.2 Detalhe por banco

**Nubank**
- Linha de compra: `13 SET •••• 1234 DESCRIÇÃO R$ 1.234,56`. Data `DD MMM` em português,
  maiúsculas. O final do cartão é opcional. Crédito vem com `−R$` (sinal de menos Unicode, não o
  hífen) ([Co-Finance](https://github.com/pvinicius27/Co-Finance/blob/main/custom_components/co_finance/central/faturas.py),
  [Finance_Assist](https://github.com/boente66/Finance_Assist/blob/main/models/layouts/nubank_fatura_layout.py)).
  Em outra extração, data, título e valor saem em 3 linhas separadas ([cakira](https://github.com/cakira/extratonupdf/blob/main/src/extratonupdf/extrato.py)).
- A categoria aparece como ícone (imagem); as transações começam por volta da página 4 (cakira).
- Totais: `Data de vencimento: 20 OUT 2026`, `Total a pagar R$`, `Fatura anterior R$`,
  `Período vigente: DD MMM a DD MMM`, cabeçalho `FATURA DD MMM AAAA` (Co-Finance).
  Bloco de próximas faturas: ⚠️ não conferido.
- Ainda dá PDF: app → Cartão → Resumo de faturas → fatura fechada → compartilhar → PDF; também
  chega por e-mail no fechamento. Só fatura fechada ([Tecnoblog](https://tecnoblog.net/responde/como-obter-uma-versao-impressa-da-fatura-do-cartao-nubank/)).
  Não confirmado na ajuda oficial do Nubank.

**Itaú**
- Linha: `DD/MM DESCRIÇÃO 1.234,56`, sem `R$`; negativo com `-` ou `−` ([joaopenedo](https://github.com/joaopenedo/Fatura-Itau-PDF-to-CSV/blob/main/parser.py)).
- Cuidado: **duas colunas na mesma linha** e texto que sai com espaços no meio das palavras
  ("PAG AM ENT O PIX") (Co-Finance). Pede agrupar por posição x/y, não por linha de texto.
- Totais: `Vencimento: DD/MM/AAAA`, `Emissão:`, `Total desta fatura`, `Total da fatura anterior`.
  Seção **`Compras parceladas - próximas faturas`** e **`Total para próximas faturas`** — não
  somar como gasto do mês. Há `Lançamentos internacionais`, `Repasse de IOF` e um bloco por cartão
  `(final 1234)` (joaopenedo, Co-Finance).

**Inter**
- Linha: `12 de out. 2025 DESCRIÇÃO - R$ 57,04`; pagamento ou crédito com `+` (`- + R$ 388,41`)
  ([alfred](https://github.com/davidbarreto/alfred/blob/main/backend/app/integrations/banco_inter/fatura_parser.py)).
  Colunas por posição x: data, descrição, beneficiário, valor (Co-Finance).
- Totais: `Data de Vencimento DD/MM/AAAA`, `Total da sua fatura`, `Fatura atual`,
  `Despesas do mês R$`, `Valor antecipado R$`, `CARTÃO 1234****5678` com `Total CARTÃO … R$`.
  Compras na seção `Despesas da fatura`; seção **`Próxima fatura`** à parte
  ([leodegeus7](https://github.com/leodegeus7/finance-manager/blob/main/scripts/inter_credit_pdf.py), Co-Finance).

**Bradesco** — **dois layouts**: o da fatura mensal (site/e-mail) e o do app Bradesco Cartões.
- Mensal: `DD/MM DESCRIÇÃO [CIDADE] 1.234,56`, sem `R$`; crédito com **`-` no fim**
  (`14.527,98 -`); cidade comprida quebra a linha e o valor desce para a de baixo
  ([cash_lens](https://github.com/heitorpolidoro/cash_lens/blob/main/lib/cash_lens/parsers/pdf_parser.ex)).
- App: dia e mês (`12`, `NOV`) em pedaços separados; `Gastos referentes ao cartão: Final 1234` (Co-Finance).
- Totais: `Vencimento DD/MM/AAAA`, `Total da fatura em real`, `TOTAL DA FATURA`, `Total para <nome>`
  por cartão, `TOTAL DE PARCELAS`, `Saldo anterior`, `Histórico de Lançamentos`; no app
  `(=) Total da fatura:` (cash_lens, Co-Finance). Próximas faturas: ⚠️ não conferido.

**C6**
- Layout: ⚠️ não conferido. A única pista vem de um repositório fraco, com cara de gerado por IA:
  `01 mai IFD IMPERIO DO CALDO L 102,99` (mês minúsculo, sem `R$`) ([FinaceAi](https://github.com/mariamalualmeida/FinaceAi)) — não serve de base.
- Download só depois que a fatura fecha; fatura abaixo de R$ 5 não baixa ([blog do C6](https://www.c6bank.com.br/blog/como-receber-a-fatura-do-meu-cartao-do-c6-bank-em-pdf), via resumo da busca).
- O app exporta também CSV dentro de um ZIP com senha ([c6_mobills](https://github.com/WanderSC/c6_mobills)).

### 2.3 Repositórios de referência

| Repo | Linguagem | Bancos | Último push | Licença |
|---|---|---|---|---|
| [pvinicius27/Co-Finance](https://github.com/pvinicius27/Co-Finance) | JS (pdf.js) + Python | Nubank, Itaú, Inter, Bradesco (3 layouts), Santander, BB, BTG, BRB, Caixa | 26/11/2026 | **não declarada** |
| [heitorpolidoro/cash_lens](https://github.com/heitorpolidoro/cash_lens) | Elixir | Bradesco, Mercado Pago | 14/10/2026 | MIT |
| [davidbarreto/alfred](https://github.com/davidbarreto/alfred) | Python | Inter | 26/11/2026 | ⚠️ não conferido |
| [leodegeus7/finance-manager](https://github.com/leodegeus7/finance-manager) | TS + Python | Inter | 05/11/2026 | ⚠️ não conferido |
| [boente66/Finance_Assist](https://github.com/boente66/Finance_Assist) | Python | Nubank | 23/11/2026 | ⚠️ não conferido |
| [joaopenedo/Fatura-Itau-PDF-to-CSV](https://github.com/joaopenedo/Fatura-Itau-PDF-to-CSV) | Python | Itaú | 13/08/2025 | ⚠️ não conferido |
| [devfelipepinho/extrator-fatura-itau-pdf](https://github.com/devfelipepinho/extrator-fatura-itau-pdf) | Python | Itaú | 18/03/2026 | MIT |
| [cakira/extratonupdf](https://github.com/cakira/extratonupdf) | Python | Nubank | 04/04/2025 | MPL-2.0 |
| [coelhoxyz/invoice-categorizer](https://github.com/coelhoxyz/invoice-categorizer) | Python | Nubank | 14/01/2026 | MIT |
| [AlexandreSenpai/Koala](https://github.com/AlexandreSenpai/Koala) | Python/JS | Nubank | 04/03/2025 | ⚠️ não conferido |
| [WanderSC/c6_mobills](https://github.com/WanderSC/c6_mobills) | Java | C6 (CSV, não PDF) | 01/10/2026 | ⚠️ não conferido |

**Atenção de licença:** o Co-Finance é a melhor referência, mas **não declara licença** — dá para
ler e aprender o formato, **não dá para copiar código**. Os de licença MIT podem ser citados e
adaptados com crédito.

### 2.4 O que só se confirma com a fatura real do Victor (no protótipo, fora do git)

- **C6 inteiro**: linha, parcela, totais, próximas faturas. Plano B: ler o CSV/XLS que o app exporta.
- **Senha** de Nubank, Itaú e Bradesco: se há, e se é igual no e-mail e no app. A do Inter e do C6
  (6 dígitos do CPF) vêm do próprio banco, mas vale testar.
- **Nubank e Bradesco**: se existe bloco de próximas faturas.
- **Bradesco**: qual layout a pessoa tem na mão (app ou e-mail) — talvez os dois.
- Se o **pdf.js** devolve a mesma ordem e os mesmos espaços que o pdfplumber dos parsers acima
  (Itaú é o caso mais difícil).
- **Ano da compra**: Nubank e Itaú só mostram dia/mês; o ano sai do vencimento. Parcela k/n traz a
  data da compra original, de meses antes.
- Layouts mudam sem aviso (vários READMEs avisam): convém guardar uma fatura real **anonimizada**
  por banco como teste, fora do git.

---

## 3. Leitura de PDF no navegador

| Biblioteca | Versão · licença | Tamanho | Texto com posição | PDF com senha | `file://` |
|---|---|---|---|---|---|
| **pdf.js** (pdfjs-dist) | 6.5.438 · Apache-2.0 ([npm](https://registry.npmjs.org/pdfjs-dist/latest)) | `pdf.min.mjs` 474 KB + `pdf.worker.min.mjs` 1,27 MB ≈ **1,75 MB** ([unpkg](https://app.unpkg.com/pdfjs-dist@6.5.438/files/build)) | Sim, `getTextContent()` com `transform` (x, y) — ⚠️ não conferido nesta rodada | Sim: `getDocument({password})` e `loadingTask.onPassword` ([API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html), [api.js](https://raw.githubusercontent.com/mozilla/pdf.js/master/src/display/api.js)) | Só sai em `.mjs` (módulo ES). Ver 3.1 |
| pdf.js 3.11.174 | Apache-2.0 | ≈ 1,4 MB, script clássico ([unpkg](https://app.unpkg.com/pdfjs-dist@3.11.174/files/build)) | Sim | Sim | Funciona com `<script>` clássico, **mas tem a CVE-2024-4367** (PDF malicioso roda JS), corrigida na 4.2.67 ([GHSA](https://github.com/advisories/GHSA-wgrm-67xf-hhpq)) |
| unpdf | 2.2.3 · MIT ([npm](https://registry.npmjs.org/unpdf/latest)) | pdf.js empacotado | Sim (é pdf.js) | Sim | Mesmo problema do pdf.js |
| pdf-lib | MIT | ⚠️ não conferido | Não extrai texto (cria/edita) — ⚠️ não conferido | — | — |
| MuPDF.js | 1.28.6 · **AGPL-3.0** ([npm](https://registry.npmjs.org/mupdf/latest)) | pacote 14,3 MB | ⚠️ não conferido | ⚠️ não conferido | WASM, ⚠️ não conferido |
| PDFium WASM (@embedpdf/pdfium) | 2.15.1 · MIT ([npm](https://registry.npmjs.org/@embedpdf/pdfium/latest)) | pacote 7,5 MB | ⚠️ não conferido | ⚠️ não conferido | WASM, ⚠️ não conferido |

### 3.1 O problema do `file://`

- O Chrome trata `file://` como origem "null": `<script type="module">` local e worker local
  falham por CORS ([MDN](https://developer.mozilla.org/docs/Web/HTTP/CORS/Errors/CORSRequestNotHttp)).
- O pdf.js trata parte disso: com origem "null", embrulha o worker num Blob; se o worker falhar,
  usa o "fake worker", que aproveita `globalThis.pdfjsWorker` se já estiver carregado
  ([api_utils.js](https://raw.githubusercontent.com/mozilla/pdf.js/master/src/display/api_utils.js), [api.js](https://raw.githubusercontent.com/mozilla/pdf.js/master/src/display/api.js)).
- O PDF entra como `Uint8Array` vindo do `<input type=file>` ou do arrastar — nenhum fetch de
  arquivo ([FAQ](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions)).
- Três caminhos (⚠️ nenhum testado no Chrome ainda):
  - **A. pdf.js por CDN** (jsDelivr/unpkg, versão fixa): deve funcionar em `file://` porque a CDN
    manda CORS `*`. Precisa de internet para baixar a biblioteca (o PDF continua local). **Mas a
    regra 5 do AGENTS.md** proíbe script de terceiros que veja a página da fatura — uma CDN é isso.
  - **B. pdf.js 6.x copiado no repositório e convertido uma vez em script clássico** (biblioteca e
    worker como `<script>` normal; o worker roda como "fake worker" na página). Funciona offline,
    no Pages e em `file://`, sem terceiros. Custo: um passo de preparo documentado, feito só quando
    a biblioteca for atualizada. ⚠️ chute que o fake worker aguenta faturas de 10–20 páginas sem
    travar a tela.
  - **C. pdf.js 3.11 clássico**: mais simples, mas com falha de segurança conhecida. Descartar.

**Recomendação:** **pdf.js 6.5.438 (≈ 1,75 MB, Apache-2.0)**, pelo caminho **B** (cópia no
repositório). É o único com texto + posição, senha, licença livre e tamanho pequeno; o caminho B
respeita a regra 5 e o "abrir o `index.html` baixado". Primeiro teste do protótipo: abrir em
`file://` no Chrome, Safari e Firefox.

---

## 4. IA no navegador

| Opção | Download | Precisa de WebGPU? | `file://` | Português para categorias |
|---|---|---|---|---|
| **Sem IA: dicionário** de comerciantes (IFOOD→Alimentação, UBER→Transporte…) | ~0,05 MB (⚠️ estimativa) | Não | Sim | Exato no que conhece; `PAG*JOSEMARIA` (pessoa) cai em "Outros" |
| **Transformers.js** + `multilingual-e5-small` int8 | lib ~10 MB ([npm](https://registry.npmjs.org/@huggingface/transformers/latest)) + modelo **118 MB** ([HF](https://huggingface.co/Xenova/multilingual-e5-small/tree/main/onnx)) | Não: WASM por padrão, WebGPU opcional ([docs](https://huggingface.co/docs/transformers.js/index)) | ⚠️ não conferido | Bom para descrição curta comparando com exemplos por categoria — ⚠️ chute |
| Transformers.js + `paraphrase-multilingual-MiniLM-L12-v2` int8 | 118 MB ([HF](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/tree/main/onnx)) | Não | ⚠️ não conferido | Parecido com o e5 — ⚠️ chute |
| **WebLLM** (MLC) | Llama-3.2-1B q4 **879 MB** · Qwen2.5-0.5B **945 MB** · Qwen2.5-1.5B **1,63 GB** · Gemma-2-2B **1,9 GB** ([config.ts](https://raw.githubusercontent.com/mlc-ai/web-llm/main/src/config.ts)) | **Sim** ([GitHub](https://github.com/mlc-ai/web-llm)) | ⚠️ não conferido | 0,5–1B fraco, 1,5B+ razoável — ⚠️ chute |
| **Chrome Built-in AI** (Gemini Nano) | sem número oficial; pede **22 GB livres** e **>4 GB de VRAM** ([doc](https://developer.chrome.com/docs/ai/prompt-api)) | GPU ou CPU forte | exige secure context ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Prompt_API)) — ⚠️ não conferido em `file://` | **Não aceita português**: só en, ja, es, de, fr ([doc](https://developer.chrome.com/docs/ai/prompt-api)). Só Chrome 148 desktop |
| wllama (GGUF em CPU) | depende do modelo (Qwen 0.5B ≈ 400 MB, ⚠️ não conferido) | Não | Sem multithread: GitHub Pages e `file://` não mandam COOP/COEP ([GitHub](https://github.com/ngxson/wllama)) | igual ao modelo |
| MediaPipe / LiteRT-LM | ⚠️ não conferido ([Google](https://developers.google.com/edge/mediapipe/solutions/genai/llm_inference/web_js)) | WebGPU | ⚠️ não conferido | ⚠️ não conferido |

**WebGPU hoje** ([caniuse](https://caniuse.com/webgpu)): Chrome e Edge desde a 113; Safari 26+
(parcial no desktop); Firefox desligado por padrão; cobertura global ~88,6%.

**Recomendação:** **dicionário primeiro (~0,05 MB), IA leve opcional.**
- Dicionário de comerciantes + correções da pessoa guardadas no navegador. Funciona em todo
  navegador e em `file://`, e resolve a maior parte (⚠️ chute: acima de 70% das linhas — medir no
  protótipo).
- Botão "classificar o resto com IA": **Transformers.js + multilingual-e5-small int8 —
  ~128 MB no total** (10 da biblioteca + 118 do modelo), baixados uma vez. Roda em WASM, sem
  WebGPU, inclusive no Firefox.
- Evitar: WebLLM (0,9–1,9 GB e WebGPU), Gemini Nano (sem português), wllama (lento sem threads).
- O mesmo problema do item 3 vale aqui: a biblioteca e o modelo vêm de onde? Do Hugging Face (rede
  de terceiros, mas só baixa o modelo; a fatura não vai) ou de cópia no repositório (118 MB no git
  é pesado). ⚠️ decidir no protótipo.

---

## 5. Chave grátis do Gemini

Fontes oficiais. Observação: as URLs `ai.google.dev/gemini-api/docs/*` agora redirecionam (301)
para `aistudio.google.com/docs/*`.

### 5.1 Limites do plano grátis
- **A página oficial não publica mais a tabela de RPM/TPM/RPD do plano grátis** para modelos de
  texto: "Rate limits … can be viewed in Google AI Studio" — os números ficam em
  `aistudio.google.com/rate-limit`, que pede login ([rate-limits](https://aistudio.google.com/docs/rate-limits.md.txt)).
  **⚠️ não conferido**: os números por modelo.
- Referência antiga, não oficial de hoje: em julho/2025, o Gemini 2.5 Flash grátis tinha 10 RPM,
  250 mil TPM e 250 RPD, segundo um post de fórum que citava a página da época
  ([fórum](https://discuss.ai.google.dev/t/limits-of-free-tier-api-vs-ai-studio/94918)).
- Regras que valem: limite **por projeto**, não por chave; o diário zera à meia-noite do Pacífico
  (5h ou 6h em Brasília); o plano grátis exige projeto ativo, às vezes verificado ([rate-limits](https://aistudio.google.com/docs/rate-limits.md.txt)).
- Modelos de texto com entrada e saída **grátis** hoje: gemini-3.8-flash, gemini-3.6-flash,
  gemini-3-flash-preview, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-4-hydrogen,
  gemini-2.5-flash, gemini-2.5-flash-lite ([pricing](https://aistudio.google.com/docs/pricing.md.txt)).
- **2.5 Flash e 2.5 Pro estão "deprecated"** e passam a ser roteados para outros modelos em
  **01/12/2026** (mesma fonte). Não fixar o protótipo no 2.5.
- Na prática: o app tem de tratar o erro HTTP 429 (limite) e mandar as descrições em lote, numa
  chamada só por fatura (⚠️ chute: 1 a 3 chamadas por fatura cabem em qualquer limite grátis).

### 5.2 O Google usa os dados? ([termos](https://aistudio.google.com/docs/terms), em vigor desde 23/03/2026)
- **Plano grátis: sim.** O Google usa o que é enviado e as respostas "to provide, improve, and
  develop" os produtos, e "human reviewers may read" a entrada e a saída. Os termos pedem para não
  mandar informação pessoal ou confidencial ao serviço grátis.
- Plano pago: não usa para melhorar produtos (a tabela de preços confirma: "Used to improve our
  products" = Yes no grátis, No no pago — [pricing](https://aistudio.google.com/docs/pricing.md.txt)).
- Idade mínima: **18 anos**. Na Europa, Suíça e Reino Unido, só serviço pago para apps oferecidos
  a usuários de lá.
- **Consequência para o Raio-X:** no modo Gemini, as descrições das compras vão ao Google, que pode
  treinar com elas e ter gente lendo. A tela precisa dizer isso com essas palavras, e o app manda
  **só a descrição** (sem nome, CPF, cartão, valores e datas, ⚠️ chute de desenho: valor não ajuda a
  categorizar).

### 5.3 Funciona direto do navegador (CORS)?
- **Sim.** Teste com `curl` nesta pesquisa (26/11/2026): `OPTIONS` em
  `generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` com origem
  `https://example.github.io` → 200, com `access-control-allow-origin` igual à origem e
  `access-control-allow-headers: content-type,x-goog-api-key`. Um `POST` sem chave voltou 403 com
  o mesmo cabeçalho CORS.
- Usar o cabeçalho `x-goog-api-key` (é o que a documentação mostra). O `?key=` na URL:
  ⚠️ não conferido, e é melhor evitar (a chave ficaria no endereço).
- `file://` manda origem "null": ⚠️ não conferido se o Google aceita.
- O Google desaconselha chave escrita no código de app web ([api-key](https://aistudio.google.com/docs/api-key.md.txt)).
  No Raio-X a chave é da própria pessoa e não fica no código; guardar só na memória da aba (ou no
  navegador, se ela marcar "lembrar").
- Restrição da chave por site existe no Google Cloud ([doc](https://docs.cloud.google.com/docs/authentication/api-keys));
  se vale para a Gemini API: ⚠️ não conferido.

### 5.4 Como a pessoa cria a chave ([api-key](https://aistudio.google.com/docs/api-key.md.txt))
1. Entrar em `aistudio.google.com/apikey` com a conta Google.
2. Clicar em "Create API key" e copiar. Quem nunca usou o Google Cloud ganha um projeto padrão
   sozinho.
3. Não precisa de cartão. Ligar a cobrança passa o projeto para o nível pago.
- O Brasil está na lista de regiões ([regiões](https://aistudio.google.com/docs/available-regions.md.txt)).

---

## 6. Recomendações para o protótipo

1. **PDF:** pdf.js 6.5.438 copiado no repositório como script clássico (caminho B do item 3),
   com `onPassword` pedindo a senha na tela e dica por banco ("6 primeiros dígitos do CPF" para
   Inter e C6). Primeiro teste: abrir em `file://` em Chrome, Safari e Firefox.
2. **Leitura:** agrupar o texto por posição x/y (linhas reais), não confiar na ordem do texto —
   o Itaú exige isso.
3. **Categorias:** dicionário de comerciantes primeiro; IA só para o que sobrar.
4. **IA no navegador:** Transformers.js + multilingual-e5-small int8, ~128 MB, sem WebGPU,
   baixado só quando a pessoa clicar.
5. **Gemini:** opcional e desligado por padrão, com aviso de que o Google pode ler e treinar;
   manda só descrições; modelo Flash-Lite atual (não o 2.5); trata o erro 429.
6. **Bancos, do mais fácil ao mais difícil** (pela quantidade de fonte achada):
   **Inter** (formato claro, parcela por extenso, senha conhecida) → **Nubank** (parcela
   `Parcela 3/10`, muitos parsers) → **Bradesco** (dois layouts, parcela solta) → **Itaú**
   (duas colunas, espaços quebrados) → **C6** (nenhuma fonte boa; depende da fatura real).
7. **Ano das parcelas:** sai da data de vencimento; parcela k/n carrega a data original.
8. **Não somar "próximas faturas"** como gasto do mês (Itaú e Inter têm essa seção).

### Riscos
- **C6 sem formato conhecido** — pode atrasar o v1 com 5 bancos.
- **`file://` não testado** — se o fake worker do pdf.js travar em fatura grande, o "abrir o
  `index.html` baixado" fica pior que o GitHub Pages.
- **Layouts mudam sem aviso** — precisa de um jeito fácil de a pessoa avisar "minha fatura não leu".
- **Gemini grátis lê os dados** — comunicação honesta é obrigatória, ou o modo vira problema de
  imagem no post do LinkedIn.
- **Limites do Gemini não públicos** — só aparecem com login no AI Studio.
- **Co-Finance sem licença** — servir só de leitura, nunca de cópia.
