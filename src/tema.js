// Tema claro/escuro. O <html> já nasce com data-tema="claro", então o script vem com defer sem piscar.
// Abre SEMPRE no claro (ordem do Victor, 15/12/2026 09:40: "deixa o claro ativo em primeiro sempre"):
// não olha o tema do sistema nem guarda a escolha. O botão troca para o escuro só nesta visita.
// Sempre grava data-tema no <html>: o CSS só olha para ele.
(function () {
  "use strict";
  const raiz = document.documentElement;
  let tema = "claro";

  function pintar() {
    raiz.setAttribute("data-tema", tema);
    const escuro = tema === "escuro";
    document.querySelectorAll("[data-alterna-tema]").forEach((b) => {
      b.setAttribute("aria-pressed", String(escuro));
      b.setAttribute(
        "aria-label",
        escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro",
      );
      b.textContent = "";
      const ic = document.createElement("span");
      ic.className = "ic";
      ic.setAttribute("aria-hidden", "true");
      ic.textContent = escuro ? "☀" : "☾";
      const rot = document.createElement("span");
      rot.className = "rot";
      rot.textContent = escuro ? "Claro" : "Escuro";
      b.append(ic, rot);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-alterna-tema]").forEach((b) =>
      b.addEventListener("click", () => {
        tema = tema === "escuro" ? "claro" : "escuro";
        pintar();
      }),
    );
    pintar();
  });
})();
