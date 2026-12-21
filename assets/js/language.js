export const language = document.documentElement.lang === "ja" ? "ja" : "en";

export function languageLink(header) {
  const link = header.querySelector("a[lang]");
  link.classList.add("language");
  // Keep the static counterpart as the target. Never forward private form data.
  const target = new URL(link.href);
  const route = new URLSearchParams(location.search).get("route");
  if (target.pathname.endsWith("/custom-tour.html") && /^route-(3|5|7|10)$/.test(route)) {
    target.searchParams.set("route", route);
  }
  function syncSection() {
    target.hash = document.getElementById(location.hash.slice(1)) ? location.hash : "";
    link.href = target.href;
  }
  syncSection();
  window.addEventListener("hashchange", syncSection);
  return link;
}

export function localizeMap(map) {
  if (language !== "ja") return;
  function label(button, text) {
    if (!button) return;
    button.title = text;
    button.setAttribute("aria-label", text);
  }
  const panel = map.getContainer();
  label(panel.querySelector(".leaflet-control-zoom-in"), "地図を拡大");
  label(panel.querySelector(".leaflet-control-zoom-out"), "地図を縮小");
  map.on("popupopen", () => {
    label(panel.querySelector(".leaflet-popup-close-button"), "詳細を閉じる");
  });
}
