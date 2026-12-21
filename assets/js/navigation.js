import { language, languageLink } from "./language.js";

const japanese = language === "ja";

export function initNavigation() {
  const header = document.querySelector("body > header");
  const main = document.querySelector("main");
  const nav = header.querySelector("nav");
  languageLink(header);
  const skip = document.createElement("a");
  main.id ||= "main";
  main.tabIndex = -1;
  skip.className = "skip";
  skip.href = "#" + main.id;
  skip.textContent = japanese ? "本文へ移動" : "Skip to content";
  header.before(skip);

  const current = location.pathname.replace(/\/$/, "/index.html");
  for (const link of nav.querySelectorAll("a")) {
    if (!link.hash && link.pathname === current) link.setAttribute("aria-current", "page");
  }

  const toggle = header.querySelector(".menu-toggle");
  const desktop = matchMedia("(min-width: 64rem)");

  function setOpen(open) {
    nav.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? (japanese ? "閉じる" : "Close") : (japanese ? "メニュー" : "Menu");
  }

  function layout() {
    toggle.hidden = desktop.matches;
    if (desktop.matches) header.querySelector(".language").before(nav);
    else toggle.after(nav);
    setOpen(desktop.matches);
  }

  layout();
  desktop.addEventListener("change", layout);
  toggle.addEventListener("click", () => setOpen(nav.hidden));
  header.addEventListener("keydown", event => {
    if (event.key === "Escape" && !desktop.matches && !nav.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!desktop.matches && !nav.hidden && !toggle.contains(event.target)) setOpen(false);
  });

  return document.querySelector("body > footer");
}
