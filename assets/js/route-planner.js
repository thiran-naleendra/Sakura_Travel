import { t, catalog, nameOf, describe, islandMap, byId, failed } from "./map.js";

async function init() {
  const { places, routes, stops } = await catalog();
  const map = islandMap();
  const choices = byId("routes");
  const list = byId("stops");
  const link = byId("custom");

  function select(route, button) {
    for (const option of choices.children) option.setAttribute("aria-pressed", option === button);
    const items = route ? stops(route) : places;
    byId("heading").textContent = route ? t("Suggested itinerary","モデルコース") : t("Destinations","目的地");
    link.href = "custom-tour.html" + (route ? "?route=" + encodeURIComponent(route.id) : "");
    link.textContent = route ? t("Customize this route","このルートを編集") : t("Plan a custom tour","旅を計画する");
    list.replaceChildren(...items.map((place, i) => {
      const item = document.createElement("li");
      const focus = document.createElement("button");
      focus.type = "button";
      focus.textContent = (route ? t("Day " + (i+1), (i+1) + "日目") + " · " : "") + nameOf(place);
      focus.onclick = () => map.focus(place);
      item.append(focus, document.createElement("br"), describe(place));
      if (route && i < items.length - 1) {
        item.append(document.createElement("br"), t("Overnight stay at guest-arranged accommodation.", "お客様ご自身で手配された宿泊施設に宿泊します。"));
      }
      return item;
    }));
    map.show(items, Boolean(route), route);
  }

  for (const route of [null, ...routes]) {
    const button = document.createElement("button");
    button.style.setProperty("--route", route?.color || "#123D3A");
    button.textContent = route ? route.stops.length + t(" days","日間") : t("All destinations","全スポット");
    button.onclick = () => select(route, button);
    choices.append(button);
  }
  choices.firstElementChild.click();
}

init().catch(failed);
