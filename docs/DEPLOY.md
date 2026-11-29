# Deploy — Raio-X da Fatura

Página estática na raiz do repositório, sem build. Publicação pelo **GitHub Pages servindo a
branch `main`, pasta raiz** (`/`). Nada aqui está ligado: ligar é gesto do lançamento, com o "sim"
do Victor (AGENTS.md, regra 7).

## Por que a branch e não um workflow

- O `index.html` já está na raiz e não há build: o Pages só precisa copiar os arquivos.
- Sem workflow não há Actions, permissões nem segredos para manter. Cada merge na `main` publica.
- O arquivo [`.nojekyll`](../.nojekyll) na raiz desliga o Jekyll, que o Pages roda por padrão em
  branch. Assim a pasta é servida como está, sem conversão de `.md`.
- Workflow (`.github/workflows/pages.yml` com `actions/upload-pages-artifact`) só vale a pena se um
  dia houver build ou se quisermos publicar só parte da pasta. Hoje não há.

## 1. Ambiente

| Ambiente | Endereço | Origem |
|---|---|---|
| Produção | https://victorsestrem.github.io/raio-x-fatura/ | `main`, pasta `/` |
| Local (desenvolver) | http://127.0.0.1:8743/ | `python3 -m http.server 8743 --bind 127.0.0.1` |
| Local (sem servidor) | `file://…/index.html` | a pasta baixada |

Sem homologação: a página não tem servidor nem dados, e o teste local é igual à produção.

## 2. Comando (como ligar)

Ordem, no dia do lançamento, só depois do "sim" do Victor:

1. **Repositório público.** O Pages em repositório privado exige plano pago; e o Raio-X é open
   source. GitHub → Settings → General → Danger Zone → Change visibility → Public.
2. **Ligar o Pages.** GitHub → Settings → Pages → Build and deployment → Source: **Deploy from a
   branch** → Branch: **`main`**, pasta **`/ (root)`** → Save. Deixe **Enforce HTTPS** marcado.

Mesmo passo 2 pela linha de comando (quem roda é a coordenadora, com o "sim" dele):

```bash
gh api -X POST repos/victorsestrem/raio-x-fatura/pages -f "source[branch]=main" -f "source[path]=/"
```

Depois de ligado, cada merge na `main` publica sozinho.

## 3. Health (como conferir)

1. Estado do Pages: `gh api repos/victorsestrem/raio-x-fatura/pages --jq .status` → `built`.
2. A página responde: `curl -sI https://victorsestrem.github.io/raio-x-fatura/ | head -1` → `HTTP/2 200`.
3. A regra de privacidade foi junto:
   `curl -s https://victorsestrem.github.io/raio-x-fatura/ | grep -c "connect-src 'none'"` → `1`.
4. No navegador: abrir o link, ler `exemplos/fatura-ficticia-nubank.pdf` e o do Inter (senha
   `123456`). Na aba Rede, nenhuma requisição depois de soltar o PDF.
5. O pdf.js carrega: `curl -sI https://victorsestrem.github.io/raio-x-fatura/vendor/pdfjs/pdf.min.js | head -1` → `200`.

## 4. Rollback (como desfazer)

- **Uma versão ruim:** reverter o merge na `main` (`git revert <sha>` em PR) — o Pages republica
  a versão anterior.
- **Tirar a página do ar:** GitHub → Settings → Pages → **Unpublish site**, ou
  `gh api -X DELETE repos/victorsestrem/raio-x-fatura/pages`.
- **Voltar o repositório a privado:** Settings → General → Change visibility → Private. Quem já
  clonou continua com a cópia.

## 5. Quem aprova

O **Victor**. Tornar o repositório público, ligar o Pages e desligar são gestos dele (ou da
coordenadora com o "sim" dele, dito na conversa). Sessão de atividade não liga nada.

## 6. Janela

Qualquer hora: não há usuário logado nem dado no servidor. No lançamento, ligar **antes** do post
do LinkedIn e conferir o item 3 primeiro. A publicação costuma levar alguns minutos depois do
merge.
