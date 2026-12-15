# Decisões

- 2026-11-26 · Raio-X da Fatura vira ferramenta grátis e open source para pessoa física, lançada com post no LinkedIn · Victor (20:34)
- 2026-11-26 · Entrada principal é link do GitHub Pages; README ensina também a abrir o index.html baixado · Victor ("1 link", 20:40)
- 2026-11-26 · Projeto com Control própria em ~/Workspace/SLabs/raio-x-fatura · Victor (20:40)
- 2026-11-26 · Tipo Sistema/App, stack HTML estático (JS no navegador, sem servidor) · Victor (via passagem da Control do HQ)
- 2026-11-26 · Repositório nasce privado; público só no lançamento e com o "sim" do Victor; sem case separado (o repo é o case) · Victor (via passagem)
- 2026-11-26 · Projeto criado com o SLabs Kit (/slabs) · Control 1.0.1
- 2026-11-27 · v1 sai sem o modo Gemini: no plano grátis o Google pode treinar e ler; a IA da v1 é só a lista de lojas e o modelo no navegador · Victor (12:24, "Sem Gemini na v1")
- 2026-11-27 · Protótipo testado pelo Victor com fatura dele: ok · Victor (12:31, "3 ok")
- 2026-11-29 · Corrigir as duas falhas do protótipo (teto do PDF, correções do navegador) antes de o código ficar público · Victor (11:06, "Corrige antes")
- 2026-11-29 · Licença MIT, "Copyright (c) 2026 SestremLabs" · Victor (12:08, "MIT")
- 2026-11-29 · Layout da página: variação 6 (barra lateral escura, tons de azul, claro por padrão com escuro) · Victor (12:46)
- 2026-12-03 · Lançamento (repo público + Pages) só depois da auditoria e da correção do código · Victor (09:16)
- 2026-12-03 · Post longo sem a frase "há mais de 10 anos" · Victor (09:16)
- 2026-12-03 · Histórico reescrito com o e-mail noreply do GitHub antes de o repositório ficar público · Victor (09:31, "Troca pelo anônimo")
- 2026-12-03 · Corrigir os 19 achados do laudo de 03/12 nos 6 lotes antes do lançamento · Victor (09:31, "Os 6 lotes")
- 2026-12-03 · Auditoria final só depois dos lotes, como reteste do laudo de 03/12 · Victor (10:52, "1 depois")
- 2026-12-03 · PDF-bomba no arquivo baixado (file://) segue travando a aba: aceito, com aviso no README · Victor (12:20, "1 A")
- 2026-12-03 · O worker do pdf.js não herda a CSP da página: aceito (pdf.js conferido pelo CI), contado no README · Victor (12:20, "2 aceita")
- 2026-12-03 · Polimento visual: aplicar as 8 mudanças do estudo (M1–M8, 30 linhas de CSS) · Victor (12:23, "Todas as 8")

## 03/12/2026 20:09 — modelo de PR fica no público
O `.github/pull_request_template.md` (campos DNS, deploy, senhas, cobrança) fica como está no repositório público. Victor: "1 manter".

## 11/12/2026 16:16 — reteste: CI parado e worker
- QA-023 (CI parado por cobrança do GitHub): esperar o lançamento; até lá os testes rodam no Mac a cada lote. Victor: "Espera o lançamento (recomendado)".
- QA-021 (worker do pdf.js fora da CSP no site): aceito, com o aviso no README (Lote 8). Victor: "Aceita (recomendado)".

## 15/12/2026 — primeira tela e tema
- Abre sempre no tema claro; o escuro só pelo botão, nesta visita, sem guardar a escolha. Victor (09:40): "deixa o claro ativo em primeiro sempre".
- Crédito no rodapé: "Feito por Sestrem Labs", com link comum, sem script. Victor (~10:19).
- Primeira tela no estilo da capa de divulgação: texto e botões à esquerda, painel de exemplo à direita (só no computador). Victor (10:38).
- É a ferramenta com layout limpo, não um site: sem seções de marketing. Victor (11:31).
