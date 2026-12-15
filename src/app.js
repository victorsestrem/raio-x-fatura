// A tela: recebe o PDF, chama a leitura e desenha o raio-x.
// Fluxo: arquivo → leitorPdf (linhas de texto) → analise (transações, parcelas, categorias…) → desenhar*.
// Texto da fatura entra na página só por textContent, nunca innerHTML (tests/sem-html.test.js confere).
(function (raiz) {
  "use strict";
  const R = raiz.RaioX;
  const U = R.util;
  const $ = (id) => document.getElementById(id);

  // Sem localStorage (bloqueado pelo navegador), as correções de categoria valem só nesta aba.
  let armazem = null;
  try { armazem = raiz.localStorage; } catch (_) { armazem = null; }
  let correcoes = R.categorias.lerCorrecoes(armazem);
  let linhasAtuais = null; // linhas da fatura na tela; null = nada lido

  // ---------- ajudantes de DOM ----------
  // el("p", "texto", "classe", ...filhos): o texto entra sempre por textContent.
  function el(tag, texto, classe, ...filhos) {
    const e = document.createElement(tag);
    if (texto !== undefined && texto !== null) e.textContent = texto;
    if (classe) e.className = classe;
    e.append(...filhos);
    return e;
  }
  function limpar(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  // Preenche uma <table>. Célula é texto ou um nó (o <select> da categoria). Valor em reais ganha a
  // classe "num"; cada célula leva data-rotulo, que vira o nome da coluna na ficha do celular.
  function tabela(alvo, cabecalho, linhas) {
    limpar(alvo);
    if (!linhas.length) { alvo.hidden = true; return; }
    alvo.hidden = false;
    const thead = el("thead", null, null, el("tr", null, null, ...cabecalho.map((c) => el("th", c))));
    const tbody = el("tbody");
    for (const l of linhas) {
      const r = el("tr");
      l.forEach((c, i) => {
        const td = el("td");
        td.dataset.rotulo = cabecalho[i];
        if (c instanceof Node) td.appendChild(c); else td.textContent = c;
        if (typeof c === "string" && /^-?R\$/.test(c.replace(/\s/g, ""))) td.className = "num";
        r.appendChild(td);
      });
      tbody.appendChild(r);
    }
    alvo.append(thead, tbody);
  }
  const mesCurto = (m) => `${U.MESES[m.mes - 1].toLowerCase()}/${String(m.ano).slice(2)}`;

  // ---------- status e senha ----------
  function status(msg, erro) {
    const s = $("status");
    s.textContent = msg || "";
    s.classList.toggle("erro", !!erro);
  }

  let fecharSenha = null; // pedido de senha aberto (fecha quando outra leitura começa)
  // Mostra o formulário de senha e espera: devolve a senha digitada, ou null se a pessoa cancelar.
  function pedirSenha(errou) {
    return new Promise((resolve) => {
      const form = $("form-senha");
      const campo = $("senha");
      form.hidden = false;
      $("senha-erro").hidden = !errou;
      campo.value = "";
      campo.focus();
      status("");
      const fim = (valor) => {
        fecharSenha = null;
        form.hidden = true;
        form.onsubmit = null;
        $("senha-cancelar").onclick = null;
        resolve(valor);
      };
      form.onsubmit = (ev) => { ev.preventDefault(); status("Abrindo…"); fim(campo.value); campo.value = ""; };
      $("senha-cancelar").onclick = () => { status("Leitura cancelada."); fim(null); };
      fecharSenha = () => fim(null);
    });
  }

  // ---------- leitura ----------
  // Texto do status para um erro da leitura (src/leitor-pdf.js dá nome aos erros que conhece).
  function mensagemDeErro(e) {
    const nome = e && e.name;
    if (nome === "LimiteExcedido") return [e.message, true];
    if (nome === "PasswordException") return ["Sem a senha não dá para ler este PDF.", true];
    if (nome === "LeituraCancelada" || /destroy|cancel/i.test(String(e && e.message))) return ["Leitura cancelada.", false];
    console.error("Raio-X: não consegui ler o PDF", e); // inesperado: fica no console para quem for investigar
    return ["Não consegui ler este PDF. Ele pode estar danificado ou num formato que ainda não conheço.", true];
  }

  async function abrirArquivo(arquivo) {
    if (!arquivo) return;
    try {
      await lerEDesenhar(arquivo);
    } finally {
      $("arquivo").value = ""; // em todo caminho: escolher o mesmo arquivo de novo dispara "change" outra vez
    }
  }

  // Uma leitura por vez: a nova descarta a anterior (tarefa do pdf.js, pedido de senha e resultado).
  // cancelarAnterior só existe enquanto uma leitura está em andamento.
  let leitura = 0, cancelarAnterior = null;
  function pararLeitura() {
    leitura++; // a leitura antiga, se terminar, vê que não vale mais e não desenha
    if (cancelarAnterior) cancelarAnterior.abort();
    cancelarAnterior = null;
    if (fecharSenha) fecharSenha();
  }
  async function lerEDesenhar(arquivo) {
    pararLeitura();
    const minha = leitura;
    const vale = () => minha === leitura;
    const controle = (cancelarAnterior = new AbortController());
    try {
      apagarResultado();
      status("Lendo o PDF…");
      let bytes;
      try {
        bytes = await R.leitorPdf.lerBytes(arquivo);
      } catch (e) {
        if (vale()) status(e.name === "LimiteExcedido" ? e.message : "Não consegui abrir o arquivo.", true);
        return;
      }
      if (!vale()) return;
      if (!R.leitorPdf.ehPDF(bytes)) {
        status("Isso não parece um PDF. Escolha o PDF da fatura do cartão.", true);
        return;
      }
      try {
        const { linhas, paginas } = await R.leitorPdf.lerPDF(bytes, pedirSenha, controle.signal);
        if (!vale()) return;
        if (!linhas.length) {
          status("Não achei texto neste PDF. Se ele é uma foto ou escaneado, esta ferramenta não consegue ler.", true);
          return;
        }
        linhasAtuais = linhas;
        desenhar();
        status(`Pronto: ${paginas} página(s) lidas.`);
      } catch (e) {
        if (!vale()) return;
        linhasAtuais = null; // a análise pode recusar o PDF (muitos lançamentos): nada fica "lido"
        status(...mensagemDeErro(e));
      }
    } finally {
      if (vale()) cancelarAnterior = null; // terminou (bem ou mal): não há mais leitura em andamento
    }
  }

  // ---------- estado da tela ----------
  // Liga ou desliga a fatura na tela: seção de resultado, data-estado do .app (o CSS muda o layout
  // por ele), as seções no menu e o total na barra lateral.
  function mostrarResultado(sim) {
    $("resultado").hidden = !sim;
    document.querySelector(".app").dataset.estado = sim ? "lido" : "vazio";
    document.querySelectorAll("#nav [data-resultado]").forEach((a) => { a.hidden = !sim; });
    $("lado-total").hidden = !sim;
  }

  // Apaga a fatura da página (não só esconde): nada dela fica no DOM para extensão, inspetor ou "Salvar como".
  const COM_DADOS = ["kpis", "resumo", "avisos", "cortar", "cortar-lead", "parcelas-resumo", "alivio", "curva", "parcelas", "parcelas-resto", "parcelas-mais-t",
    "assinaturas-resumo", "assinaturas", "barras", "compras", "estranhas-resumo", "estranhas", "lado-valor", "lado-meta", "total-valor", "total-meta",
    "n-cortar", "n-parcelas", "n-assinaturas", "n-categorias", "n-estranhas"];
  const ROTULO_CURVA = $("curva").getAttribute("aria-label"); // o fixo do index.html (QA-020)
  function apagarResultado() {
    linhasAtuais = null;
    $("curva").setAttribute("aria-label", ROTULO_CURVA);
    mostrarResultado(false);
    COM_DADOS.forEach((id) => limpar($(id)));
    $("parcelas-mais").hidden = true;
    $("parcelas-mais").open = false;
  }

  // ---------- desenho ----------
  function desenhar() {
    const r = R.analise.analisar(linhasAtuais, correcoes);
    mostrarResultado(true);
    desenharTotal(r);
    desenharKpis(r);
    desenharContagens(r);
    desenharResumo(r);
    desenharCortar(r);
    desenharParcelas(r);
    desenharAssinaturas(r);
    desenharCategorias(r);
    desenharEstranhas(r);
  }

  const somaCortar = (r) => r.cortar.reduce((s, o) => s + o.porAno, 0);
  const quantasEstranhas = (r) => r.estranhas.repetidas.length + r.estranhas.tarifas.length;

  // Total da fatura = compras menos créditos e estornos desta fatura (o que o PDF cobra);
  // pagamento da fatura anterior não entra. As compras brutas ficam só no Resumo.
  // Aparece no alto do resumo (o maior número da tela) e na barra lateral (que some no celular).
  function desenharTotal(r) {
    const creditos = U.centavos(r.transacoes
      .filter((t) => t.tipo === "credito" && t.secao === "atual")
      .reduce((s, t) => s + Math.abs(t.valor), 0));
    const liquido = U.dinheiro(U.centavos(r.totalCompras - creditos));
    const meta = r.vencimento ? `${r.nomeBanco} · vence ${U.dataCurta(r.vencimento)}` : r.nomeBanco;
    $("lado-valor").textContent = liquido;
    $("lado-meta").textContent = meta;
    $("total-valor").textContent = liquido;
    $("total-meta").textContent = creditos
      ? `${U.dinheiro(r.totalCompras)} em compras − ${U.dinheiro(creditos)} em créditos · ${meta}`
      : meta;
  }

  // Os quatro números grandes do resumo.
  function desenharKpis(r) {
    const k = limpar($("kpis"));
    const est = quantasEstranhas(r);
    [
      ["Parcelas no mês", U.dinheiro(r.parcelas.totalMes), `${U.dinheiro(r.parcelas.totalFalta)} ainda por pagar`, ""],
      ["Assinaturas", U.dinheiro(r.assinaturas.mensal), `${U.dinheiro(r.assinaturas.anual)} por ano`, ""],
      ["Cobranças estranhas", U.dinheiro(r.estranhas.total), est ? `${est} item(ns) para conferir` : "nada estranho", est ? "alerta" : ""],
      ["Dá para cortar", U.dinheiro(somaCortar(r)), "por ano, somando as ideias", "realce"],
    ].forEach(([rot, v, d, cls]) => {
      k.appendChild(el("div", null, "kpi" + (cls ? " " + cls : ""),
        el("p", rot, "sobre"), el("p", v, "v"), el("p", d, "d")));
    });
  }

  // A contagem de cada seção, ao lado do nome no menu.
  function desenharContagens(r) {
    $("n-cortar").textContent = r.cortar.length;
    $("n-parcelas").textContent = r.parcelas.itens.length;
    $("n-assinaturas").textContent = r.assinaturas.lista.length;
    $("n-categorias").textContent = r.categorias.lista.length;
    $("n-estranhas").textContent = quantasEstranhas(r);
  }

  function desenharResumo(r) {
    const dl = limpar($("resumo"));
    const itens = [
      ["Banco", r.nomeBanco],
      ["Vencimento", r.vencimento ? `${U.dataCurta(r.vencimento)}/${r.vencimento.ano}` : "não encontrado"],
      ["Compras", U.dinheiro(r.totalCompras)],
      ["Lançamentos lidos", `${r.compras.length} compras · ${r.transacoes.length - r.compras.length - r.proximas} pagamentos e créditos`],
      ["Categorizado", `${r.categorias.percentualCategorizado}% do valor`],
    ];
    for (const [k, v] of itens) dl.append(el("dt", k), el("dd", v));
    const av = limpar($("avisos"));
    const avisos = r.avisos.slice();
    if (!r.compras.length) avisos.push("Não reconheci nenhuma compra. O formato desta fatura pode ser novo para o Raio-X.");
    if (r.proximas) avisos.push(`${r.proximas} lançamento(s) de próximas faturas ficaram fora da conta deste mês.`);
    avisos.forEach((a) => av.appendChild(el("li", a)));
  }

  function desenharCortar(r) {
    const total = somaCortar(r);
    $("cortar-lead").textContent = total ? `até ${U.dinheiro(total)} por ano` : "";
    const ol = limpar($("cortar"));
    if (!r.cortar.length) { ol.appendChild(el("li", "Nada óbvio para cortar nesta fatura.")); return; }
    for (const o of r.cortar) {
      const topo = el("div", null, "cortar-topo", el("strong", o.titulo), el("span", `até ${U.dinheiro(o.porAno)} por ano`, "destaque"));
      ol.appendChild(el("li", null, null, topo, el("p", o.detalhe)));
    }
  }

  // ---------- parcelas ----------
  function desenharParcelas(r) {
    const p = r.parcelas;
    limpar($("alivio"));
    limpar($("curva")).setAttribute("aria-label", ROTULO_CURVA); // fatura sem parcela não herda os meses da anterior (QA-020)
    if (!p.itens.length) {
      $("parcelas-resumo").textContent = "Nenhuma compra parcelada nesta fatura.";
      tabela($("parcelas"), [], []);
      $("parcelas-mais").hidden = true;
      return;
    }
    const mini = (rotulo, valor) => el("div", null, "mini", el("span", rotulo, "mini-r"), el("strong", valor, "mini-v"));
    limpar($("parcelas-resumo")).append(
      mini("Compras parceladas", String(p.itens.length)),
      mini("Nesta fatura", U.dinheiro(p.totalMes)),
      mini("Ainda por pagar depois", U.dinheiro(p.totalFalta)));
    desenharAlivio(p.alivio);
    desenharCurva(p.curva);
    desenharTabelaParcelas(p.itens);
  }

  // Um cartão por mês em que a fatura fica mais leve (até 6 meses).
  function desenharAlivio(alivio) {
    const ul = $("alivio");
    const meses = alivio.slice(0, 6);
    ul.dataset.n = String(meses.length); // a grade do CSS escolhe colunas sem cartão sozinho na linha
    for (const g of meses) {
      const li = el("li", null, "alivio-card",
        el("span", U.nomeMes(g.mes), "mini-r"),
        el("strong", `− ${U.dinheiro(g.cai)}`, "mini-v"),
        el("span", g.quantas === 1 ? "acaba 1 parcela" : `acabam ${g.quantas} parcelas`, "alivio-n"));
      li.title = R.parcelas.fraseAlivio(g);
      ul.appendChild(li);
    }
  }

  // Gráfico de colunas: quanto de parcela entra em cada fatura (até 18 meses). Para o leitor de tela,
  // os mesmos números vão no aria-label (QA-017).
  function desenharCurva(curva) {
    const meses = curva.slice(0, 18);
    const maior = Math.max(...curva.map((c) => c.valor), 1);
    const alvo = $("curva");
    alvo.setAttribute("aria-label", "Parcela em cada fatura: " +
      meses.map((c) => `${U.nomeMes(c.mes)}, ${U.dinheiro(c.valor)}`).join("; "));
    for (const c of meses) {
      const barra = el("div", null, "barra-v");
      barra.style.height = `${Math.max(2, Math.round((c.valor / maior) * 100))}%`;
      const col = el("div", null, "coluna", barra, el("span", mesCurto(c.mes), "rotulo"));
      col.title = `${U.nomeMes(c.mes)}: ${U.dinheiro(c.valor)}`;
      alvo.appendChild(col);
    }
  }

  // As que ainda têm parcela pela frente vêm antes; as que acabam nesta fatura (falta R$ 0,00), por último.
  // Na tela, só as primeiras; o resto fica num "ver todas" (fatura real com 75 parcelas virava 4.000 px).
  const PARCELAS_VISIVEIS = 10;
  function desenharTabelaParcelas(itens) {
    const ordem = [...itens].sort((a, b) => (a.falta > 0 ? 0 : 1) - (b.falta > 0 ? 0 : 1));
    const cab = ["Compra", "Parcela", "Valor", "Falta pagar", "Última em"];
    const linha = (i) => [i.loja, `${i.atual}/${i.total}`, U.dinheiro(i.valor), U.dinheiro(i.falta), U.nomeMes(i.ultima)];
    tabela($("parcelas"), cab, ordem.slice(0, PARCELAS_VISIVEIS).map(linha));
    const resto = ordem.slice(PARCELAS_VISIVEIS);
    tabela($("parcelas-resto"), cab, resto.map(linha));
    const mais = $("parcelas-mais");
    mais.open = false;
    mais.hidden = !resto.length;
    const acabam = resto.filter((i) => !(i.falta > 0)).length;
    $("parcelas-mais-t").textContent = resto.length
      ? `Ver as outras ${resto.length} parcelas` + (acabam ? ` (${acabam} acabam nesta fatura)` : "")
      : "";
  }

  // ---------- assinaturas, categorias e estranhas ----------
  function desenharAssinaturas(r) {
    const a = r.assinaturas;
    $("assinaturas-resumo").textContent = a.lista.length
      ? `${a.lista.length} provável(is) assinatura(s): ${U.dinheiro(a.mensal)} por mês, ${U.dinheiro(a.anual)} por ano.`
      : "Não achei assinaturas conhecidas nesta fatura.";
    tabela($("assinaturas"), ["Serviço", "Por mês", "Por ano"],
      a.lista.map((s) => [s.nome, U.dinheiro(s.mensal), U.dinheiro(s.anual)]));
  }

  function desenharCategorias(r) {
    const barras = limpar($("barras"));
    r.categorias.lista.forEach((c, i) => {
      const barra = el("div", null, "barra-h");
      barra.style.width = `${Math.max(1, Math.round(c.parte * 100))}%`;
      barra.style.background = `var(--tom-${Math.min(i, 8)})`;
      barras.appendChild(el("div", null, "barra-linha",
        el("span", c.categoria, "barra-nome"),
        el("div", null, "trilho", barra),
        el("span", `${U.dinheiro(c.total)} · ${Math.round(c.parte * 100)}%`, "barra-valor")));
    });
    // "Outros" primeiro (é o que mais pede correção), depois do maior valor para o menor.
    const compras = [...r.compras]
      .sort((a, b) => (a.categoria === "Outros" ? -1 : 0) - (b.categoria === "Outros" ? -1 : 0) || b.valor - a.valor);
    tabela($("compras"), ["Data", "Compra", "Valor", "Categoria"], compras.map((t) =>
      [U.dataCurta(t.data), t.descricao, U.dinheiro(t.valor), seletorCategoria(t, r.compras.indexOf(t))]));
  }

  // O <select> que corrige a categoria de uma compra. A correção vale para a loja (t.chave), fica
  // guardada neste navegador e redesenha a tela; o foco volta ao mesmo seletor (QA-005).
  function seletorCategoria(t, indice) {
    const sel = el("select");
    const n = String(indice); // a mesma compra tem o mesmo número depois de redesenhar
    sel.dataset.compra = n;
    sel.setAttribute("aria-label", `Categoria de ${t.descricao}`);
    for (const c of R.categorias.CATEGORIAS) {
      const o = el("option", c);
      o.value = c;
      if (c === t.categoria) o.selected = true;
      sel.appendChild(o);
    }
    sel.addEventListener("change", () => {
      correcoes = R.categorias.salvarCorrecao(armazem, correcoes, t.chave, sel.value);
      desenhar();
      [...$("compras").querySelectorAll("select")].find((s) => s.dataset.compra === n)?.focus();
    });
    return sel;
  }

  function desenharEstranhas(r) {
    const e = r.estranhas;
    const lista = [...e.repetidas, ...e.tarifas];
    $("estranhas-resumo").textContent = lista.length
      ? `${lista.length} item(ns) para conferir, somando ${U.dinheiro(e.total)}.`
      : "Nada estranho: nenhuma cobrança repetida e nenhuma tarifa.";
    tabela($("estranhas"), ["O quê", "Data", "Valor", "Por quê"], lista.map((x) => [
      x.descricao, U.dataCurta(x.data), U.dinheiro(x.excesso),
      x.tipo === "repetida" ? `cobrada ${x.vezes} vezes no mesmo dia, mesmo valor` : "tarifa, juros ou IOF",
    ]));
  }

  // ---------- navegação: o menu marca a seção que está na tela ----------
  const links = [...document.querySelectorAll("#nav a")];
  if ("IntersectionObserver" in raiz) {
    const obs = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle("ativo", a.hash === `#${e.target.id}`));
    }), { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll("section.sec").forEach((s) => obs.observe(s));
  }

  // ---------- eventos ----------
  // Arrastar vale na área de entrada inteira (botões e texto), não só no botão.
  const zona = $("entrada");
  $("arquivo").addEventListener("change", (ev) => abrirArquivo(ev.target.files[0]));
  ["dragenter", "dragover"].forEach((n) => zona.addEventListener(n, (ev) => { ev.preventDefault(); zona.classList.add("ativa"); }));
  ["dragleave", "drop"].forEach((n) => zona.addEventListener(n, () => zona.classList.remove("ativa")));
  zona.addEventListener("drop", (ev) => { ev.preventDefault(); abrirArquivo(ev.dataTransfer.files[0]); });
  // Soltar fora da zona não deixa o navegador abrir o PDF por cima da página.
  window.addEventListener("dragover", (ev) => ev.preventDefault());
  window.addEventListener("drop", (ev) => ev.preventDefault());
  $("apagar-correcoes").addEventListener("click", () => {
    correcoes = R.categorias.apagarCorrecoes(armazem);
    if (linhasAtuais) desenhar();
    status("Correções de categoria apagadas deste navegador.");
  });
  // Com uma fatura na tela ou uma leitura em andamento, "Ler fatura" no menu recomeça do zero (QA-027).
  $("nav-ler").addEventListener("click", (ev) => {
    if (!linhasAtuais && !cancelarAnterior) return; // nada lido nem lendo: o link só leva à área de entrada
    ev.preventDefault();
    pararLeitura();
    apagarResultado();
    status("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  $("outra").addEventListener("click", () => {
    pararLeitura(); // leitura em andamento não desenha por cima depois (QA-027)
    apagarResultado();
    status("");
    $("entrada").scrollIntoView({ behavior: "smooth" });
    $("arquivo").click();
  });
})(globalThis);
