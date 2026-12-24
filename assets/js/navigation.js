import { loadData } from "./data-loader.js";
import { language, languageLink } from "./language.js";

const japanese = language === "ja";

export function initNavigation() {
  const header = document.querySelector("body > header");
  const main = document.querySelector("main");
  const nav = header.querySelector("nav");
  const home = header.querySelector("a").href;
  languageLink(header);
  const quick = header.querySelector(".quick");
  if (quick) {
    import("./whatsapp.js").then(({ inquiryLink }) =>
      inquiryLink("custom-tour", "", language)
    ).then(url => {
      if (!url) return;
      quick.href = url;
      quick.dataset.service = "custom-tour";
    }).catch(console.warn);
  }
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
    if (!desktop.matches && !nav.hidden && (!header.contains(event.target) || event.target.closest('a'))) setOpen(false);
  });

  const footer = document.querySelector("body > footer");
  addServices(nav, footer, home).catch(console.warn);
  return footer;
}

async function addServices(nav, footer, home) {
  const group = (await loadData("navigation")).find(item => item.id === "services");
  if (!group) return;
  const menu = document.createElement("details");
  menu.className = "service-menu";
  const toggle = document.createElement("summary");
  toggle.textContent = group.title[language];
  const list = document.createElement("div");
  const foot = document.createElement("nav");
  foot.className = "service-links";
  foot.setAttribute("aria-label", group.title[language]);
  const overview = nav.querySelector('[href$="#services"]');
  if (overview) {
    overview.replaceWith(menu);
    overview.textContent = japanese ? "サービス一覧" : "All services";
    list.append(overview);
  } else nav.firstElementChild.after(menu);
  for (const item of group.children) {
    const link = document.createElement("a");
    link.href = new URL(item.path, home);
    link.textContent = item.title[language];
    if (link.pathname === location.pathname) link.setAttribute("aria-current", "page");
    list.append(link);
    foot.append(link.cloneNode(true));
  }
  menu.append(toggle, list);
  footer.append(foot);
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      event.stopPropagation();
      menu.open = false;
      toggle.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false;
  });
  // Touch browsers can blur the summary before dispatching the link click.
  // Only dismiss on a confirmed focus move outside the dropdown.
  document.addEventListener("focusin", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
}
