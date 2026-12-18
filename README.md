# Raio-X da Fatura

[![testes](https://github.com/victorsestrem/raio-x-fatura/actions/workflows/testes.yml/badge.svg)](https://github.com/victorsestrem/raio-x-fatura/actions/workflows/testes.yml)

**Português** · [English](README.en.md)

[![Tela do Raio-X da Fatura com uma fatura de exemplo: total, parcelas e onde cortar](img/capa.png)](https://victorsestrem.github.io/raio-x-fatura/ "Abrir o Raio-X da Fatura")

Arraste o PDF da fatura do cartão e veja parcelas, assinaturas, para onde foi o dinheiro,
cobranças estranhas e onde cortar. Grátis e de código aberto. Tudo acontece no seu navegador,
sem cadastro e sem instalar nada. A página só conversa com o próprio site: sua fatura não é enviada
para lugar nenhum.

## Abrir a página

**https://victorsestrem.github.io/raio-x-fatura/**

## Como usar pelo link

1. Abra o link acima no computador (Chrome, Edge ou Safari).
2. Baixe o PDF da fatura no app ou no site do banco.
3. Arraste o PDF para a área da página, ou clique nela para escolher o arquivo.
4. Se o PDF tiver senha, a página pede. No Inter e no C6, costuma ser os 6 primeiros dígitos do
   CPF. A senha só destrava o arquivo ali; ela não é guardada.
5. Pronto: aparecem o resumo, onde cortar, as parcelas, as assinaturas, as categorias e as
   cobranças estranhas.

Quer testar antes com a sua? Use um PDF inventado da pasta [`exemplos/`](exemplos/) — o do Inter
tem a senha `123456`.

## Como usar sem internet (baixando a pasta)

A página também funciona aberta direto do computador, sem servidor e sem internet:

1. No GitHub, clique em **Code → Download ZIP** e descompacte. Ou, com git:

   ```bash
   git clone https://github.com/victorsestrem/raio-x-fatura.git
   ```

2. Abra o arquivo `index.html` com dois cliques (ele abre no navegador como `file://`).
3. Use do mesmo jeito: arraste o PDF da fatura.

Toda a leitura de PDF vem junto, na pasta [`vendor/pdfjs/`](vendor/pdfjs/). Nada é baixado de fora.

## O que a página mostra

- **Parcelas:** cada compra parcelada, quanto falta pagar, quando acaba e quanto a fatura cai em
  cada mês ("em março a fatura cai R$ X: acabam N parcelas").
- **Assinaturas:** Netflix, Spotify, Google, Apple, Amazon Prime e outras, com o total por mês e
  por ano.
- **Para onde foi o dinheiro:** cada compra numa categoria. Dá para corrigir a categoria de uma
  loja; a correção fica guardada no seu navegador e vale nas próximas faturas.
- **Cobranças estranhas:** a mesma compra repetida no mesmo dia, tarifas, IOF, anuidade, juros,
  multa, seguro e encargos.
- **Onde cortar:** até 3 sugestões com a maior economia por ano.

Parcelas, assinaturas e categorias são lidas por regras escritas no código, sem inteligência
artificial.

## Privacidade: a fatura não sai do navegador

O PDF é lido dentro da sua aba. Não existe servidor do Raio-X: a página é só um arquivo HTML com
JavaScript. Não tem cadastro, analytics nem rastreador, e nenhum script vem de outro site.

Você não precisa acreditar na gente. Dá para conferir de três jeitos:

1. **O código é aberto e curto.** Qualquer pessoa lê os arquivos de [`src/`](src/) e confere que
   nada da fatura é enviado. Essa é a garantia principal.
2. **A regra do próprio navegador.** O `index.html` traz uma política de segurança
   (Content-Security-Policy) com `connect-src 'none'`. Ela manda o navegador **bloquear as
   conexões** que o JavaScript da página tente abrir: `fetch`, XHR, WebSocket, imagens e scripts de
   outros sites. Veja a linha no topo do [`index.html`](index.html). Ela tem limite: não impede a
   página de **ir para outro endereço** (um link, um redirecionamento) nem o **WebRTC** (o canal de
   chamada de voz e vídeo do navegador). É uma segunda trava, não a única.
   No site, a leitura do PDF roda num *worker* — um ajudante em segundo plano — e a regra da página
   não vale lá dentro. Esse ajudante é o próprio pdf.js, conferido byte a byte pelo teste automático
   do repositório ([`vendor/pdfjs/SHA256SUMS`](vendor/pdfjs/SHA256SUMS)). Como a regra não vale
   ali, um script estranho que já esteja rodando na página (uma extensão do navegador, por exemplo)
   conseguiria pedir ao worker que buscasse um endereço de fora.
3. **A aba Rede.** Abra as ferramentas do desenvolvedor (F12 ou `Cmd+Option+I` no Mac), vá na aba
   **Rede** (Network), recarregue a página e leia uma fatura. Só aparecem arquivos do próprio site
   (`.html`, `.css`, `.js`, e o `pdf.worker.min.js` cada vez que você solta um PDF). Nenhum pedido
   leva a fatura nem vai para outro endereço.

Quer certeza total? Baixe a pasta e abra o `index.html` com a internet desligada (veja
[Como usar sem internet](#como-usar-sem-internet-baixando-a-pasta)). Sem rede, nada sai.

O que fica no seu computador: só as correções de categoria que você fizer (nome da loja e
categoria), no `localStorage` do navegador. O conteúdo da fatura não é guardado. Para apagar, use o
botão "Apagar minhas correções", na seção "Para onde foi o dinheiro".

## Bancos suportados

| Banco | Estado | Exemplo fictício |
|---|---|---|
| Nubank | Lê parcelas, assinaturas e categorias | [`fatura-ficticia-nubank.pdf`](exemplos/fatura-ficticia-nubank.pdf) |
| Inter | Lê; pede a senha do PDF | [`fatura-ficticia-inter-senha-123456.pdf`](exemplos/fatura-ficticia-inter-senha-123456.pdf) |
| Itaú | Lê, inclusive a fatura em duas colunas | [`fatura-ficticia-itau.pdf`](exemplos/fatura-ficticia-itau.pdf) |
| Bradesco | Lê, inclusive parcela solta na linha | [`fatura-ficticia-bradesco.pdf`](exemplos/fatura-ficticia-bradesco.pdf) |
| C6 Bank | **Aproximado**: formato ainda não conferido com uma fatura real | — |
| Outros | Leitor genérico, **aproximado**; a página avisa "banco não reconhecido" | — |

Os formatos vieram de pesquisa pública ([`docs/PESQUISA.md`](docs/PESQUISA.md), seção 2) e de
faturas inventadas. Um banco pode mudar o layout sem aviso.

## Limitações

- **Leitura por regras.** Se o banco mudar o formato da fatura, a leitura pode falhar ou sair
  errada. Confira sempre com o PDF.
- **C6 e bancos fora da lista** saem aproximados.
- **PDF escaneado** (foto da fatura) não funciona: a página lê o texto do PDF, não a imagem.
- **Uma fatura por vez.** Ainda não junta vários meses nem exporta planilha.
- **Datas das parcelas** saem do vencimento da fatura. Sem vencimento, elas são aproximadas (a
  página avisa).
- **Categorias** vêm de uma lista de lojas. Loja fora da lista cai em "Outros" até você corrigir.
- **Firefox ainda não testado.** A página foi testada no Chrome e no Safari.
- **Edge não testado à parte.** Ele usa o mesmo motor do Chrome.
- **Sem IA nesta versão.**
- **Use só o endereço oficial** (no topo) ou a pasta baixada. Outro site pode mostrar a página
  dentro dele, num quadro, para enganar: ele não lê a fatura, mas pode pôr botões falsos por cima.
- **PDF adulterado.** A página lê o texto do PDF como ele está, até texto invisível. Uma fatura
  falsa pode esconder uma linha que não aparece na tela e vira compra na análise.
- **PDF de origem duvidosa abre melhor pelo site.** Lá, um PDF montado para travar é parado em 8
  segundos. Na pasta baixada, o mesmo PDF pode congelar a aba por quase um minuto: feche e abra de novo.

## Como o código está organizado

```
index.html         a página (uma só) e a política de segurança (CSP)
estilo.css         o visual, claro e escuro
src/
  util.js          reais, meses e texto sem acento
  leitor-pdf.js    abre o PDF com o pdf.js, com teto de tamanho, páginas e tempo, e pede a senha
  linhas.js        junta os pedaços de texto de cada página em linhas, pela posição
  bancos.js        descobre o banco e o vencimento e transforma cada linha em transação
  parcelas.js      reconhece "parcela 3/10" e calcula quanto falta e quando acaba
  categorias.js    categoria de cada loja, assinaturas e correções guardadas no navegador
  analise.js       junta tudo: cobranças estranhas, categorias somadas e onde cortar
  app.js           a tela: recebe o arquivo e desenha cada seção
  tema.js          o botão claro/escuro
vendor/pdfjs/      pdf.js da Mozilla, conferido por SHA256SUMS
tests/             testes com node --test, sem dependência
exemplos/          faturas fictícias
ferramentas/       gera os exemplos, prepara o pdf.js e a capa de divulgação
```

O caminho de uma fatura, do PDF à tela:

```
PDF → leitor-pdf.js → linhas.js → bancos.js + parcelas.js → analise.js + categorias.js → app.js
      texto das       linhas      transações               o raio-x                       a tela
      páginas
```

1. **`app.js`** recebe o arquivo (escolhido ou arrastado) e chama o leitor.
2. **`leitor-pdf.js`** confere o tamanho, abre o PDF com o pdf.js e devolve o texto de cada página.
3. **`linhas.js`** junta os pedaços de texto em linhas, pela posição na página (não pela ordem).
4. **`bancos.js`** lê cada linha no formato do banco e devolve as transações: compra ou crédito,
   desta fatura ou das próximas. **`parcelas.js`** acha a parcela na descrição.
5. **`analise.js`** põe categoria em cada compra (**`categorias.js`**) e calcula parcelas,
   assinaturas, cobranças estranhas, categorias e onde cortar.
6. **`app.js`** desenha cada seção, sempre com `textContent`. Com a fatura na tela, o `.app` ganha
   `data-estado="lido"` e o CSS troca o layout.

Os arquivos de `src/` são scripts comuns, sem `import`, para a página funcionar aberta direto do
computador (`file://`). No navegador cada um se registra em `RaioX`; no Node, em `module.exports`.
Por isso os testes carregam os mesmos arquivos com `require`.

## Rodar os testes

Precisa só de um [Node.js](https://nodejs.org/) recente (testado no 24). Sem `npm install`:

```bash
node --test tests/*.test.js
```

(ou `npm test`, que roda o mesmo comando.)

Os testes leem linhas inventadas de cada banco e os PDFs de [`exemplos/`](exemplos/) de ponta a
ponta.

Para ver a página por um servidor local enquanto desenvolve:

```bash
python3 -m http.server 8743 --bind 127.0.0.1
```

e abra `http://127.0.0.1:8743/`.

## Como contribuir

Sua fatura não leu direito, ou seu banco não está na lista? Ajuda é bem-vinda.

- **Nunca envie fatura real**, nem print com dado real — nem em issue, nem em pull request. Isso
  vale para a sua e para a de qualquer pessoa. O `.gitignore` já bloqueia `*.pdf` fora de
  `exemplos/`.
- **Passo a passo** (rodar, testar, adicionar um banco novo com fatura fictícia e as regras do
  código): [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Qualidade e segurança

Antes do lançamento, o projeto passou por três rodadas de auditoria, todas públicas em
[`docs/qa/`](docs/qa/). A última é o [laudo de 15/12/2026](docs/qa/LAUDO-2026-12-15.md):

| O quê | Resultado |
|---|---|
| Teste de invasão (pentest) local | ~30 ataques com PDFs fabricados nesta rodada (42 na primeira); nenhum dado da fatura saiu da aba e nenhum texto do PDF virou código |
| Achados | todos os críticos, altos e médios corrigidos; 2 baixos aceitos, com o motivo no laudo |
| Testes automáticos | 74, rodando a cada PR ([CI](.github/workflows/testes.yml)) |
| Lighthouse no celular | 99 de desempenho; acessibilidade e boas práticas 100 |
| Dependências | nenhuma em tempo de execução além do pdf.js, copiado em [`vendor/pdfjs/`](vendor/pdfjs/) e conferido por hash ([`SHA256SUMS`](vendor/pdfjs/SHA256SUMS)) |
| Política de segurança (CSP) | `connect-src 'none'` bloqueia os pedidos de rede da página para outros endereços (os limites estão na seção de privacidade acima) |

Achou uma falha? Veja [`SECURITY.md`](SECURITY.md) e avise em particular.

## Como este projeto foi feito

O código foi escrito com IA (Claude Code), em sessões coordenadas e revisadas por uma pessoa: cada
envio ao GitHub e cada merge na `main` dependeram do "sim" do Victor. Os arquivos desse
processo ficaram no repositório de propósito, para quem quiser ver como foi feito:

- [`AGENTS.md`](AGENTS.md) e [`CLAUDE.md`](CLAUDE.md): as instruções que a IA lê antes de mexer no
  código. [`ESCOPO.md`](ESCOPO.md) é a ficha do projeto.
- [`.claude/`](.claude/): regras extras para a IA, por pasta.
- [`docs/decisoes.md`](docs/decisoes.md): cada decisão, com data e quem decidiu.
- [`docs/SUBIDAS.md`](docs/SUBIDAS.md): cada envio e cada merge, com quem aprovou e como desfazer.
  Ali, *Control* é a sessão de IA que coordena as outras.
- [`docs/qa/`](docs/qa/): os laudos das auditorias feitas antes do lançamento (segurança, privacidade,
  acessibilidade), com cada problema achado. Está público de propósito: dá para conferir o que
  estava errado e, no histórico, como foi corrigido.

## Licença

Código sob a [licença MIT](LICENSE). A leitura de PDF usa o [pdf.js](https://mozilla.github.io/pdf.js/)
da Mozilla, sob a licença Apache-2.0 — veja [`THIRD_PARTY.md`](THIRD_PARTY.md).
