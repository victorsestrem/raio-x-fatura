// Tema claro/escuro. Carregado no <head> para não piscar o tema errado.
// Sem escolha salva: segue o sistema. Com escolha: grava neste navegador (com try/catch — pode estar bloqueado).
// Sempre grava data-tema no <html>: o CSS só olha para ele (não repete as cores num @media).
(function () {
  "use strict";
  const CHAVE = "raiox-tema";
  const raiz = document.documentElement;
  let escolha = null; // "claro", "escuro" ou null (segue o sistema)
  try { escolha = localStorage.getItem(CHAVE); } catch (_) { escolha = null; }
  if (escolha !== "claro" && escolha !== "escuro") escolha = null;

  const sistemaEscuro = () => !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  const atual = () => escolha || (sistemaEscuro() ? "escuro" : "claro");

  function pintar() {
    raiz.setAttribute("data-tema", atual());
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
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-alterna-tema]").forEach((b) => b.addEventListener("click", () => {
      escolha = atual() === "escuro" ? "claro" : "escuro";
      try { localStorage.setItem(CHAVE, escolha); } catch (_) { /* sem armazenamento: vale só nesta visita */ }
      pintar();
    }));
    pintar();
  });
  pintar(); // já no <head>, antes de desenhar: sem piscar o tema errado
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", pintar);
})();
