# Raio-X da Fatura (Credit Card Bill X-Ray)

[![testes](https://github.com/victorsestrem/raio-x-fatura/actions/workflows/testes.yml/badge.svg)](https://github.com/victorsestrem/raio-x-fatura/actions/workflows/testes.yml)

[Português](README.md) · **English**

[![Raio-X da Fatura screen with a sample bill: total, installments and where to cut](img/capa.png)](https://victorsestrem.github.io/raio-x-fatura/ "Open Raio-X da Fatura")

Drop your credit card bill PDF and see installments, subscriptions, where the money went, odd
charges, and where to cut back. Free and open source. Everything happens in your browser, with no
sign-up and nothing to install. The page only talks to its own site: your bill is not sent
anywhere.

The app's screens are in Brazilian Portuguese, because it reads bills from Brazilian banks.

## Open the page

**https://victorsestrem.github.io/raio-x-fatura/**

## How to use it from the link

1. Open the link above on a computer (Chrome, Edge, or Safari).
2. Download your bill PDF from your bank's app or website.
3. Drag the PDF onto the page, or click the drop area to pick the file.
4. If the PDF is password-protected, the page asks for it. For Inter and C6, it's usually the
   first 6 digits of your CPF. The password only unlocks the file right there; it isn't stored.
5. Done: you get the summary, where to cut back, installments, subscriptions, categories, and odd
   charges.

Want to try it first? Use a made-up PDF from the [`exemplos/`](exemplos/) folder — the Inter one
has the password `123456`.

## How to use it offline (downloading the folder)

The page also works opened straight from your computer, with no server and no internet:

1. On GitHub, click **Code → Download ZIP** and unzip it. Or, with git:

   ```bash
   git clone https://github.com/victorsestrem/raio-x-fatura.git
   ```

2. Double-click `index.html` (it opens in the browser as `file://`).
3. Use it the same way: drop in your bill PDF.

The whole PDF reader ships with it, in [`vendor/pdfjs/`](vendor/pdfjs/). Nothing is downloaded from
anywhere else.

## What the page shows

- **Installments:** every purchase split into installments, how much is left, when it ends, and how
  much the bill drops each month ("in March the bill drops R$ X: N installments end").
- **Subscriptions:** Netflix, Spotify, Google, Apple, Amazon Prime, and others, with the total per
  month and per year.
- **Where the money went:** each purchase in a category. You can fix a store's category; the fix is
  saved in your browser and applies to future bills.
- **Odd charges:** the same purchase repeated on the same day, fees, IOF (Brazilian tax on foreign
  purchases), annual fee, interest, late fees, insurance, and finance charges.
- **Where to cut back:** up to 3 suggestions with the largest yearly savings.

Installments, subscriptions, and categories are read by rules written in the code, with no
artificial intelligence.

## Privacy: your bill never leaves the browser

The PDF is read inside your tab. There is no Raio-X server: the page is just an HTML file with
JavaScript. No sign-up, no analytics, no trackers, and no script from any other site.

You don't have to take our word for it. There are three ways to check:

1. **The code is open and short.** Anyone can read the files in [`src/`](src/) and confirm that
   nothing from your bill is sent. That's the main guarantee.
2. **The browser's own rule.** `index.html` carries a security policy (Content-Security-Policy)
   with `connect-src 'none'`. It tells the browser to **block the connections** the page's
   JavaScript tries to open: `fetch`, XHR, WebSocket, images, and scripts from other sites. See the
   line at the top of [`index.html`](index.html). It has limits: it doesn't stop the page from
   **going to another address** (a link, a redirect), and it doesn't cover **WebRTC** (the
   browser's voice and video call channel). It's a second lock, not the only one.
   On the website, the PDF is read in a *worker* (a background helper), and the page's rule doesn't
   apply inside it. That helper is pdf.js itself, checked byte for byte by the repository's automated
   test ([`vendor/pdfjs/SHA256SUMS`](vendor/pdfjs/SHA256SUMS)). Because the rule doesn't apply
   there, a foreign script already running on the page (a browser extension, for example) could
   ask the worker to fetch an outside address.
3. **The Network tab.** Open the developer tools (F12, or `Cmd+Option+I` on a Mac), go to the
   **Network** tab, reload the page, and read a bill. Only files from the site itself show up
   (`.html`, `.css`, `.js`, and `pdf.worker.min.js` each time you drop a PDF). No request carries
   the bill or goes to any other address.

Want to be completely sure? Download the folder and open `index.html` with your internet turned off
(see [How to use it offline](#how-to-use-it-offline-downloading-the-folder)). No network, nothing
goes out.

What stays on your computer: only the category fixes you make (store name and category), in the
browser's `localStorage`. The bill's content isn't stored. To erase them, use the "Apagar minhas
correções" (erase my fixes) button in the "Para onde foi o dinheiro" (where the money went) section.

## Supported banks

| Bank | Status | Made-up sample |
|---|---|---|
| Nubank | Reads installments, subscriptions, and categories | [`fatura-ficticia-nubank.pdf`](exemplos/fatura-ficticia-nubank.pdf) |
| Inter | Reads; asks for the PDF password | [`fatura-ficticia-inter-senha-123456.pdf`](exemplos/fatura-ficticia-inter-senha-123456.pdf) |
| Itaú | Reads, including the two-column bill | [`fatura-ficticia-itau.pdf`](exemplos/fatura-ficticia-itau.pdf) |
| Bradesco | Reads, including an installment loose on the line | [`fatura-ficticia-bradesco.pdf`](exemplos/fatura-ficticia-bradesco.pdf) |
| C6 Bank | **Approximate**: format not yet checked against a real bill | — |
| Others | Generic reader, **approximate**; the page warns "bank not recognized" | — |

The formats come from public research ([`docs/PESQUISA.md`](docs/PESQUISA.md), section 2, in
Portuguese) and from made-up bills. A bank can change its layout without notice.

## Limitations

- **Rule-based reading.** If a bank changes its bill format, reading may fail or come out wrong.
  Always double-check against the PDF.
- **C6 and banks not on the list** come out approximate.
- **Scanned PDFs** (a photo of the bill) don't work: the page reads the PDF's text, not the image.
- **One bill at a time.** It doesn't combine months or export a spreadsheet yet.
- **Installment dates** come from the bill's due date. Without a due date, they're approximate (the
  page says so).
- **Categories** come from a list of stores. A store not on the list falls under "Outros" (Other)
  until you fix it.
- **Firefox not tested yet.** The page has been tested in Chrome and Safari.
- **Edge not tested separately.** It runs on the same engine as Chrome.
- **No AI in this version.**
- **Only use the official address** (at the top) or the downloaded folder. Another site can show
  the page inside itself, in a frame, to trick you: it can't read your bill, but it can lay fake
  buttons over it.
- **Tampered PDFs.** The page reads the PDF's text as is, even invisible text. A fake bill can hide
  a line that doesn't show on screen and turns into a purchase in the analysis.
- **Open PDFs from unknown sources on the website.** There, a PDF built to freeze the page is
  stopped after 8 seconds. In the downloaded folder, the same PDF can freeze the tab for almost a
  minute: close it and open it again.

## How the code is organized

```
index.html         the page (just one) and the security policy (CSP)
estilo.css         the look, light and dark
src/
  util.js          reais, months and accent-free text
  leitor-pdf.js    opens the PDF with pdf.js, with size, page and time limits, and asks for the password
  linhas.js        joins each page's text pieces into lines, by position
  bancos.js        finds the bank and the due date and turns each line into a transaction
  parcelas.js      recognizes "parcela 3/10" and works out what is left and when it ends
  categorias.js    each store's category, subscriptions and corrections saved in the browser
  analise.js       puts it all together: odd charges, category totals and where to cut
  app.js           the screen: takes the file and draws each section
  tema.js          the light/dark button
vendor/pdfjs/      Mozilla's pdf.js, checked by SHA256SUMS
tests/             node --test tests, no dependencies
exemplos/          made-up bills
ferramentas/       generates the samples, prepares pdf.js and the social preview image
```

A bill's path, from PDF to screen: `leitor-pdf.js` (text of each page) → `linhas.js` (lines) →
`bancos.js` + `parcelas.js` (transactions) → `analise.js` + `categorias.js` (the x-ray) → `app.js`
(the screen, always through `textContent`). With a bill on screen, `.app` gets
`data-estado="lido"` and the CSS switches the layout.

The files in `src/` are plain scripts, with no `import`, so the page works opened straight from
disk (`file://`). In the browser each one registers itself on `RaioX`; in Node, on `module.exports`.
That is why the tests load the same files with `require`.

## Running the tests

All you need is a recent [Node.js](https://nodejs.org/) (tested on 24). No `npm install`:

```bash
node --test tests/*.test.js
```

(or `npm test`, which runs the same command.)

The tests read made-up lines from each bank and parse the PDFs in [`exemplos/`](exemplos/) end to
end.

To view the page through a local server while developing:

```bash
python3 -m http.server 8743 --bind 127.0.0.1
```

and open `http://127.0.0.1:8743/`.

## Contributing

Your bill didn't read right, or your bank isn't on the list? Help is welcome.

- **Never send a real bill**, or a screenshot with real data — not in an issue, not in a pull
  request. That goes for yours and for anyone else's. `.gitignore` already blocks `*.pdf` outside
  `exemplos/`.
- **Step by step** (run it, test it, add a new bank with a made-up bill, and the code rules):
  [`CONTRIBUTING.md`](CONTRIBUTING.md) (in Portuguese).

## Quality and security

Before launch the project went through three audit rounds, all public in [`docs/qa/`](docs/qa/)
(in Portuguese). The latest is the [December 15, 2026 report](docs/qa/LAUDO-2026-12-15.md):

| What | Result |
|---|---|
| Local penetration test | ~30 attacks with crafted PDFs in this round (42 in the first); no bill data left the tab and no PDF text became code |
| Findings | every critical, high and medium finding fixed; 2 low ones accepted, with the reason in the report |
| Automated tests | 74, run on every PR ([CI](.github/workflows/testes.yml)) |
| Lighthouse on mobile | 99 performance; accessibility and best practices 100 |
| Dependencies | none at runtime besides pdf.js, vendored in [`vendor/pdfjs/`](vendor/pdfjs/) and checked by hash ([`SHA256SUMS`](vendor/pdfjs/SHA256SUMS)) |
| Content Security Policy | `connect-src 'none'` blocks the page's network requests to other addresses (the limits are in the privacy section above) |

Found a vulnerability? See [`SECURITY.md`](SECURITY.md) and report it privately.

## How this project was built

The code was written with AI (Claude Code), in sessions coordinated and reviewed by one person:
every push to GitHub and every merge into `main` needed Victor's "yes". The files from that
process stay in the repository on purpose, for anyone who wants to see how it was made (they are in
Portuguese):

- [`AGENTS.md`](AGENTS.md) and [`CLAUDE.md`](CLAUDE.md): the instructions the AI reads before
  touching the code. [`ESCOPO.md`](ESCOPO.md) is the project's fact sheet.
- [`.claude/`](.claude/): extra rules for the AI, per folder.
- [`docs/decisoes.md`](docs/decisoes.md): every decision, with the date and who made it.
- [`docs/SUBIDAS.md`](docs/SUBIDAS.md): every push and merge, with who approved it and how to undo
  it. There, *Control* is the AI session that coordinates the others.
- [`docs/qa/`](docs/qa/): the audit reports written before launch (security, privacy,
  accessibility), with every problem found. It is public on purpose: you can check what was wrong
  and, in the history, how it was fixed.

## License

Code under the [MIT License](LICENSE). PDF reading uses Mozilla's
[pdf.js](https://mozilla.github.io/pdf.js/), under the Apache-2.0 License — see
[`THIRD_PARTY.md`](THIRD_PARTY.md).
