# Raio-X da Fatura — AGENTS.md

```
Herdar SLabs Kit: sim (projeto interno da SestremLabs)
Tipo de projeto: Sistema/App
Motor de melhorias: ligado (régua = SLabs Kit)
Resumo de subida: obrigatório — todo push/PR, merge na main e deploy em homologação ou
produção termina com o resumo da skill `resumo-de-subida` (o que subiu, aprovações, o que falta,
esperando você, risco/volta atrás e previsão).
Push: só por ordem do Victor, um a um — ele diz "push", a coordenadora roda `liberar-push.sh`,
empurra e grava a linha em `docs/SUBIDAS.md`; sessão de atividade nunca empurra.
Open source: sim — exceção declarada pelo Victor em 26/11/2026 20:34 ("o raio x vira open source").
O repositório nasce PRIVADO e só fica PÚBLICO no lançamento, com o "sim" dele.
```

## O que é
Site de uma página, grátis e de código aberto, para pessoa física. A pessoa arrasta o PDF da fatura
do cartão e vê, sem cadastro e sem instalar nada: parcelas (quanto falta, quando acaba, alívio mês a
mês), assinaturas esquecidas, para onde foi o dinheiro, cobranças estranhas e onde cortar.
Brief: `slabs-hq/docs/produtos/raio-x-fatura/BRIEF.md`.

## Stack
- HTML estático + JavaScript no navegador. **Sem servidor.** Roda pelo GitHub Pages e também abrindo
  o `index.html` baixado.
- Leitura do PDF no navegador: pdf.js 6.5.438 (build legacy) copiado em `vendor/pdfjs/` como script clássico.
- IA opcional em dois modos, dito com honestidade na tela: modelo no navegador (nada sai da máquina)
  ou chave grátis do Gemini da própria pessoa (texto vai ao Google, com nome e número do cartão
  apagados antes).
- Comandos (zero build; quem usa só abre o `index.html`):
  - testes: `node --test tests/*.test.js` (sem `npm install`; inclui leitura ponta a ponta dos PDFs de `exemplos/`)
  - servidor só para desenvolver: `python3 -m http.server 8743 --bind 127.0.0.1` (a 8899 é o Portal local do Mac)
  - refazer os exemplos fictícios: `node ferramentas/gerar-exemplos.mjs`
  - atualizar o pdf.js: `npm pack pdfjs-dist@<versão>`, extrair e `node ferramentas/preparar-pdfjs.mjs <pacote>/legacy/build`

## Regras do projeto
1. **A fatura nunca sai do navegador** — nenhuma chamada de rede com o conteúdo do PDF, exceto o modo
   Gemini escolhido pela pessoa, e só depois de apagar nome e número do cartão.
2. **Fatura real de ninguém entra no git.** Testes com faturas do Victor ficam fora do repositório
   (`~/Documents/raio-x-faturas-teste/` ou pasta indicada por ele). No repo, só exemplos fictícios em
   `exemplos/`. O `.gitignore` bloqueia `*.pdf` fora de `exemplos/`.
3. **Parcelas são lidas por código, sem IA** (padrão `PARC 03/10` e variantes por banco).
4. v1: Nubank, Itaú, Inter, Bradesco, C6. Outros bancos depois.
5. Nada de rastreador, analytics ou script de terceiros que veja a página da fatura.
6. Textos da tela em português; README em português e inglês.
7. Nada fica público (repo, Pages, post) sem o "sim" do Victor.

## Mapa de pastas
```
index.html        # a página (a criar no protótipo)
src/              # JS por assunto: leitura do PDF, parcelas, assinaturas, categorias, IA
exemplos/         # faturas FICTÍCIAS para teste
docs/             # decisões, aprendizados, specs, melhorias, SUBIDAS.md
.claude/rules/    # regras com escopo por pasta
```
