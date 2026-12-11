# Spec — protótipo v1 (sem IA)

> Saída do `/clarificar` sobre o brief (`slabs-hq/docs/produtos/raio-x-fatura/BRIEF.md`) e a pesquisa
> (`docs/PESQUISA.md`, ramo `claude/festive-raman-0008cf`, commit `a3eb036`). 27/11/2026.
> Sessão não assistida: as perguntas sem resposta pronta ficaram com a opção mais simples, marcada
> em **Suposições**. **Aceita em 27/11/2026:** o Victor testou o protótipo com uma fatura dele
> ("3 ok", 12:31, em `docs/decisoes.md`) e o PR #2 entrou na main no mesmo minuto (`11de77b`).

## Objetivo
Uma página estática (`index.html`) que lê o PDF da fatura do cartão dentro do navegador e mostra
parcelas, assinaturas, categorias, cobranças estranhas e onde cortar, sem servidor e sem IA.

## Critérios de aceite
1. **Abre sem servidor.** Dado o repositório baixado, quando a pessoa abre `index.html` por `file://`
   no Chrome, então a página carrega o pdf.js local (sem CDN) e lê um PDF de `exemplos/`.
2. **Abre por servidor estático.** Dado `python3 -m http.server` na pasta, quando a pessoa abre
   `http://localhost:<porta>/`, então o mesmo PDF é lido igual.
3. **Nenhuma rede com a fatura.** Dado o DevTools aberto na aba Rede, quando a pessoa lê um PDF, então
   não aparece nenhuma requisição além dos arquivos da própria pasta (html, css, js).
4. **Arrastar ou escolher.** Dado a tela inicial, quando a pessoa arrasta um PDF para a área ou clica
   em "escolher arquivo", então a leitura começa; arquivo que não é PDF mostra "Isso não parece um PDF".
5. **PDF com senha.** Dado um PDF protegido, quando ele é aberto, então a tela pede a senha com a dica
   por banco (Inter e C6: 6 primeiros dígitos do CPF) e, com senha errada, avisa e pede de novo.
6. **Linhas por posição.** O texto de cada página é agrupado em linhas pela coordenada y (tolerância
   de meia altura de letra) e ordenado por x dentro da linha.
7. **Banco reconhecido.** Dado o texto da fatura, o leitor escolhe o banco (Nubank, Inter, Itaú,
   Bradesco, C6) por palavras do cabeçalho; sem reconhecer, usa o leitor genérico e diz "banco não
   reconhecido, leitura aproximada".
8. **Parcelas.** Dadas linhas com `Parcela 3/10` (Nubank), `03/10` no fim (Itaú), `(Parcela 08 de 10)`
   (Inter), `03/10` solto ou `(03/10)` (Bradesco), então cada compra parcelada vira {loja, parcela
   atual, total, valor da parcela}, com: quanto falta (`valor × (total − atual)`), mês da última
   parcela (a partir do vencimento da fatura) e alívio mês a mês ("em março a fatura cai R$ X: acabam N
   parcelas").
9. **Próximas faturas fora da conta.** Linhas depois de "próximas faturas" / "Próxima fatura" não
   entram no gasto do mês nem nas parcelas.
10. **Pagamentos e créditos fora do gasto.** "Pagamento", estorno e valores negativos não somam como
    gasto.
11. **Assinaturas.** Lojas do dicionário (Netflix, Spotify, Google, Apple, Amazon Prime, Disney,
    Max, Globoplay, Deezer, YouTube, Microsoft, Adobe, ChatGPT/OpenAI, Uber One, iFood Clube…) viram
    assinatura com total por mês e por ano (`× 12`).
12. **Categorias.** Cada compra recebe categoria pelo dicionário; a pessoa pode trocar a categoria de
    uma loja na tela e a troca fica guardada no navegador (`localStorage`) e vale na próxima fatura.
    A tela mostra o % do valor categorizado (fora "Outros").
13. **Cobranças estranhas.** Marca: mesma loja e mesmo valor no mesmo dia (repetida); tarifas, IOF,
    anuidade, juros, multa, seguro, "encargos".
14. **Onde cortar.** Mostra até 3 sugestões com a maior economia por ano, escolhidas entre: cancelar
    assinaturas, contestar repetidas, evitar tarifas/IOF/anuidade, reduzir a maior categoria
    variável em 20%.
15. **Aviso de privacidade.** A tela diz, sempre visível: "Sua fatura não sai deste navegador".
16. **Sem rastreador.** O `index.html` não carrega nenhum script ou fonte de fora.
17. **Testes.** `node --test tests/*.test.js` roda sem `npm install` e passa, com linhas fictícias de cada banco.
18. **Exemplo.** `exemplos/` tem ao menos um PDF fictício (nomes e valores inventados) que a página lê.

## Fora de escopo
IA no navegador e modo Gemini · README pt/en · GitHub Pages · post do LinkedIn · vários meses
juntos · exportar CSV · C6 com formato confirmado (depende de fatura real).

## Decisões tomadas (pergunta → resposta)
- Biblioteca de PDF → pdf.js 6.5.438 copiado no repo, caminho B da pesquisa (Control, 27/11/2026).
- Categorias → dicionário, sem IA (pesquisa §4, aprovada).
- Somar "próximas faturas"? → não (brief do chip).

## Suposições marcadas (opção mais simples, sem resposta do Victor)
- **S1.** O pdf.js 6.x vem como módulo (`.mjs`); a conversão para script clássico é feita uma vez por
  um script do repo (`ferramentas/preparar-pdfjs.mjs`, roda com `node`) e o resultado fica commitado em
  `vendor/pdfjs/`. Quem usa não roda nada.
- **S2.** O ano das compras sai do vencimento; a parcela atual vence nesta fatura, a última vence
  `total − atual` meses depois.
- **S3.** Valor da parcela = valor da linha (não o total da compra).
- **S4.** "Onde cortar" de categoria variável usa 20% de corte como sugestão fixa.
- **S5.** C6: leitor genérico (`DD mmm DESCRIÇÃO 1.234,56`), marcado "não confirmado".
- **S6.** Correções de categoria guardadas por loja normalizada (maiúsculas, sem números e `*`).
