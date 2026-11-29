// A tela: recebe o PDF, chama a leitura e desenha o raio-x.
// Texto da fatura entra na página só por textContent (nunca innerHTML).
(function (raiz) {
  "use strict";
  const R = raiz.RaioX;
  const U = R.util;
  const $ = (id) => document.getElementById(id);

  let armazem = null;
  try { armazem = raiz.localStorage; } catch (_) { armazem = null; }
  let correcoes = R.categorias.lerCorrecoes(armazem);
  let linhasAtuais = null;

  // ---------- ajudantes de DOM ----------
  function el(tag, texto, classe) {
    const e = document.createElement(tag);
    if (texto !== undefined && texto !== null) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
  }
  function limpar(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function tabela(alvo, cabecalho, linhas) {
    limpar(alvo);
    if (!linhas.length) { alvo.hidden = true; return; }
    alvo.hidden = false;
    const thead = el("thead");
    const tr = el("tr");
    cabecalho.forEach((c) => tr.appendChild(el("th", c)));
    thead.appendChild(tr);
    const tbody = el("tbody");
    for (const l of linhas) {
      const r = el("tr");
      l.forEach((c) => {
        const td = el("td");
        if (c instanceof Node) td.appendChild(c); else td.textContent = c;
        if (typeof c === "string" && /^-?R\$/.test(c.replace(/\s/g, ""))) td.className = "num";
        r.appendChild(td);
      });
      tbody.appendChild(r);
    }
    alvo.appendChild(thead);
    alvo.appendChild(tbody);
  }
  const data = (d) => `${String(d.dia).padStart(2, "0")}/${String(d.mes).padStart(2, "0")}`;
  const mesCurto = (m) => `${U.MESES[m.mes - 1].toLowerCase()}/${String(m.ano).slice(2)}`;

  // ---------- status e senha ----------
  function status(msg, erro) {
    const s = $("status");
    s.textContent = msg || "";
    s.classList.toggle("erro", !!erro);
  }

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
        form.hidden = true;
        form.onsubmit = null;
        $("senha-cancelar").onclick = null;
        resolve(valor);
      };
      form.onsubmit = (ev) => { ev.preventDefault(); status("Abrindo…"); fim(campo.value); campo.value = ""; };
      $("senha-cancelar").onclick = () => { status("Leitura cancelada."); fim(null); };
    });
  }

  // ---------- leitura ----------
  async function abrirArquivo(arquivo) {
    if (!arquivo) return;
    $("resultado").hidden = true;
    status("Lendo o PDF…");
    let bytes;
    try {
      bytes = new Uint8Array(await arquivo.arrayBuffer());
    } catch (_) {
      status("Não consegui abrir o arquivo.", true);
      return;
    }
    if (!R.leitorPdf.ehPDF(bytes)) {
      status("Isso não parece um PDF. Escolha o PDF da fatura do cartão.", true);
      return;
    }
    try {
      const { linhas, paginas } = await R.leitorPdf.lerPDF(bytes, pedirSenha);
      if (!linhas.length) {
        status("Não achei texto neste PDF. Se ele é uma foto ou escaneado, esta ferramenta não consegue ler.", true);
        return;
      }
      linhasAtuais = linhas;
      desenhar();
      status(`Pronto: ${paginas} página(s) lidas.`);
    } catch (e) {
      if (e && e.name === "LimiteExcedido") status(e.message, true);
      else if (e && e.name === "PasswordException") status("Sem a senha não dá para ler este PDF.", true);
      else if (e && /destroy|cancel/i.test(String(e.message))) status("Leitura cancelada.");
      else status("Não consegui ler este PDF. Ele pode estar danificado ou num formato que ainda não conheço.", true);
    } finally {
      $("arquivo").value = "";
    }
  }

  // ---------- desenho ----------
  function desenhar() {
    const r = R.analise.analisar(linhasAtuais, correcoes);
    $("resultado").hidden = false;
    desenharResumo(r);
    desenharCortar(r);
    desenharParcelas(r);
    desenharAssinaturas(r);
    desenharCategorias(r);
    desenharEstranhas(r);
  }

  function desenharResumo(r) {
    const dl = limpar($("resumo"));
    const compras = r.transacoes.filter((t) => t.secao === "atual" && t.tipo === "compra");
    const itens = [
      ["Banco", r.nomeBanco],
      ["Vencimento", r.vencimento ? `${String(r.vencimento.dia).padStart(2, "0")}/${String(r.vencimento.mes).padStart(2, "0")}/${r.vencimento.ano}` : "não encontrado"],
      ["Compras nesta fatura", U.dinheiro(r.totalCompras)],
      ["Lançamentos lidos", `${compras.length} compras · ${r.transacoes.length - compras.length - r.proximas} pagamentos e créditos`],
      ["Categorizado", `${r.categorias.percentualCategorizado}% do valor`],
    ];
    for (const [k, v] of itens) { dl.appendChild(el("dt", k)); dl.appendChild(el("dd", v)); }
    const av = limpar($("avisos"));
    const avisos = r.avisos.slice();
    if (!compras.length) avisos.push("Não reconheci nenhuma compra. O formato desta fatura pode ser novo para o Raio-X.");
    if (r.proximas) avisos.push(`${r.proximas} lançamento(s) de próximas faturas ficaram fora da conta deste mês.`);
    avisos.forEach((a) => av.appendChild(el("li", a)));
  }

  function desenharCortar(r) {
    const ol = limpar($("cortar"));
    if (!r.cortar.length) { ol.appendChild(el("li", "Nada óbvio para cortar nesta fatura.")); return; }
    for (const o of r.cortar) {
      const li = el("li");
      const topo = el("div", null, "cortar-topo");
      topo.appendChild(el("strong", o.titulo));
      topo.appendChild(el("span", `até ${U.dinheiro(o.porAno)} por ano`, "destaque"));
      li.appendChild(topo);
      li.appendChild(el("p", o.detalhe));
      ol.appendChild(li);
    }
  }

  function desenharParcelas(r) {
    const p = r.parcelas;
    const ul = limpar($("alivio"));
    const curva = limpar($("curva"));
    if (!p.itens.length) {
      $("parcelas-resumo").textContent = "Nenhuma compra parcelada nesta fatura.";
      tabela($("parcelas"), [], []);
      return;
    }
    $("parcelas-resumo").textContent =
      `${p.itens.length} compra(s) parcelada(s): ${U.dinheiro(p.totalMes)} nesta fatura e ${U.dinheiro(p.totalFalta)} ainda por pagar depois dela.`;
    p.alivio.slice(0, 6).forEach((g) => ul.appendChild(el("li", R.parcelas.fraseAlivio(g))));
    const maior = Math.max(...p.curva.map((c) => c.valor), 1);
    for (const c of p.curva.slice(0, 18)) {
      const col = el("div", null, "coluna");
      col.title = `${U.nomeMes(c.mes)}: ${U.dinheiro(c.valor)}`;
      const barra = el("div", null, "barra-v");
      barra.style.height = `${Math.max(2, Math.round((c.valor / maior) * 100))}%`;
      col.appendChild(barra);
      col.appendChild(el("span", mesCurto(c.mes), "rotulo"));
      curva.appendChild(col);
    }
    tabela($("parcelas"), ["Compra", "Parcela", "Valor", "Falta pagar", "Última em"],
      p.itens.map((i) => [i.loja, `${i.atual}/${i.total}`, U.dinheiro(i.valor), U.dinheiro(i.falta), U.nomeMes(i.ultima)]));
  }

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
    for (const c of r.categorias.lista) {
      const linha = el("div", null, "barra-linha");
      linha.appendChild(el("span", c.categoria, "barra-nome"));
      const trilho = el("div", null, "trilho");
      const barra = el("div", null, "barra-h");
      barra.style.width = `${Math.max(1, Math.round(c.parte * 100))}%`;
      trilho.appendChild(barra);
      linha.appendChild(trilho);
      linha.appendChild(el("span", `${U.dinheiro(c.total)} · ${Math.round(c.parte * 100)}%`, "barra-valor"));
      barras.appendChild(linha);
    }
    const compras = r.transacoes.filter((t) => t.secao === "atual" && t.tipo === "compra")
      .sort((a, b) => (a.categoria === "Outros" ? -1 : 0) - (b.categoria === "Outros" ? -1 : 0) || b.valor - a.valor);
    tabela($("compras"), ["Data", "Compra", "Valor", "Categoria"], compras.map((t) => {
      const sel = el("select");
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
      });
      return [data(t.data), t.descricao, U.dinheiro(t.valor), sel];
    }));
  }

  function desenharEstranhas(r) {
    const e = r.estranhas;
    const lista = [...e.repetidas, ...e.tarifas];
    $("estranhas-resumo").textContent = lista.length
      ? `${lista.length} item(ns) para conferir, somando ${U.dinheiro(e.total)}.`
      : "Nada estranho: nenhuma cobrança repetida e nenhuma tarifa.";
    tabela($("estranhas"), ["O quê", "Data", "Valor", "Por quê"], lista.map((x) => [
      x.descricao, data(x.data), U.dinheiro(x.excesso),
      x.tipo === "repetida" ? `cobrada ${x.vezes} vezes no mesmo dia, mesmo valor` : "tarifa, juros ou IOF",
    ]));
  }

  // ---------- eventos ----------
  const zona = $("zona");
  $("arquivo").addEventListener("change", (ev) => abrirArquivo(ev.target.files[0]));
  ["dragenter", "dragover"].forEach((n) => zona.addEventListener(n, (ev) => { ev.preventDefault(); zona.classList.add("ativa"); }));
  ["dragleave", "drop"].forEach((n) => zona.addEventListener(n, () => zona.classList.remove("ativa")));
  zona.addEventListener("drop", (ev) => { ev.preventDefault(); abrirArquivo(ev.dataTransfer.files[0]); });
  // Soltar fora da zona não deixa o navegador abrir o PDF por cima da página.
  window.addEventListener("dragover", (ev) => ev.preventDefault());
  window.addEventListener("drop", (ev) => ev.preventDefault());
  $("outra").addEventListener("click", () => {
    linhasAtuais = null;
    $("resultado").hidden = true;
    status("");
    $("entrada").scrollIntoView({ behavior: "smooth" });
    $("arquivo").click();
  });
})(globalThis);
