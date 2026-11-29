// Tema claro/escuro das variações. Carregado no <head> para não piscar o tema errado.
// Sem escolha salva: segue o sistema. Com escolha: grava em localStorage (com try/catch — pode estar bloqueado).
(function () {
  "use strict";
  const CHAVE = "raiox-layouts-tema";
  const raiz = document.documentElement;
  let salvo = null;
  try { salvo = localStorage.getItem(CHAVE); } catch (_) { salvo = null; }
  if (salvo === "claro" || salvo === "escuro") raiz.setAttribute("data-tema", salvo);

  const sistemaEscuro = () => !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  const atual = () => raiz.getAttribute("data-tema") || (sistemaEscuro() ? "escuro" : "claro");

  function pintar() {
    const escuro = atual() === "escuro";
    document.querySelectorAll("[data-alterna-tema]").forEach((b) => {
      b.setAttribute("aria-pressed", String(escuro));
      b.setAttribute("aria-label", escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro");
      b.textContent = "";
      const ic = document.createElement("span");
      ic.className = "ic";
      ic.setAttribute("aria-hidden", "true");
      ic.textContent = escuro ? "☀" : "☾";
      b.append(ic, escuro ? "Claro" : "Escuro");
    });
    document.dispatchEvent(new CustomEvent("tema-mudou", { detail: atual() }));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-alterna-tema]").forEach((b) => b.addEventListener("click", () => {
      const novo = atual() === "escuro" ? "claro" : "escuro";
      raiz.setAttribute("data-tema", novo);
      try { localStorage.setItem(CHAVE, novo); } catch (_) { /* sem armazenamento: vale só nesta visita */ }
      pintar();
    }));
    pintar();
    if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", pintar);
  });

  // Dentro do todas.html (num iframe), quem manda no tema é a página de fora.
  window.addEventListener("message", (ev) => {
    if (ev.source !== window.parent || !ev.data || (ev.data.raioxTema !== "claro" && ev.data.raioxTema !== "escuro")) return;
    raiz.setAttribute("data-tema", ev.data.raioxTema);
    pintar();
  });
})();
