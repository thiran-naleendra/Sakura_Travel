import { t, catalog, nameOf, islandMap, byId, failed } from "./map.js";
import { inquiryButton } from "./whatsapp.js";
import { language } from "./language.js";

async function init() {
  const { places, routes, stops } = await catalog();
  const routeId = new URLSearchParams(location.search).get("route");
  const initial = routes.find(route => route.id === routeId);
  const chosen = initial ? stops(initial) : [];
  const map = islandMap();
  const form = byId("planner");
  const { arrival, departure, travelers, transport, guide, notes } = form.elements;
  const picker = byId("destination");
  const add = byId("add");
  const list = byId("chosen");
  const notice = byId("notice");
  const result = byId("result");
  let revision = 0;

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  arrival.min = departure.min = today.toISOString().slice(0,10);
  arrival.oninput = () => { departure.min = arrival.value || arrival.min; };

  function invalidate() {
    revision++;
    result.hidden = true;
    byId("send").replaceChildren();
  }
  form.addEventListener("input", invalidate);

  function refresh() {
    invalidate();
    const remaining = places.filter(place => !chosen.includes(place));
    picker.replaceChildren(...remaining.map(place => new Option(nameOf(place), place.slug)));
    picker.disabled = add.disabled = !remaining.length;
    notice.textContent = chosen.length ? "" : t("Add at least one destination.","目的地を1つ以上追加してください。");
    list.replaceChildren(...chosen.map((place, i) => {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = (i+1) + ". " + nameOf(place);
      row.append(name);
      for (const [step, symbol, label] of [
        [-1,"↑",t("Move up","上へ")], [1,"↓",t("Move down","下へ")], [0,"×",t("Remove","削除")]
      ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = symbol;
        button.setAttribute("aria-label", label + " " + nameOf(place));
        button.disabled = step !== 0 && !chosen[i+step];
        button.onclick = () => {
          chosen.splice(i,1);
          if (step) chosen.splice(i+step,0,place);
          refresh();
          const next = list.children[Math.min(i+step,chosen.length-1)];
          (next?.querySelector("button:enabled") || add).focus();
        };
        row.append(button);
      }
      return row;
    }));
    const match = routes.find(route => route.stops.length === chosen.length &&
      route.stops.every((slug, i) => slug === chosen[i].slug));
    map.show(chosen.length ? chosen : places, Boolean(chosen.length), match);
  }

  add.onclick = () => {
    const place = places.find(item => item.slug === picker.value);
    if (!place || chosen.includes(place)) return;
    chosen.push(place);
    refresh();
    notice.textContent = nameOf(place) + t(" added.","を追加しました。");
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (!chosen.length) {
      picker.focus();
      notice.textContent = t("Select a destination and press Add stop.","目的地を選び、追加を押してください。");
      return;
    }
    invalidate();
    const version = revision;
    const summary = [
      t("Dates","日程") + " · " + arrival.value + " – " + departure.value,
      t("Travelers","人数") + " · " + travelers.value,
      t("Itinerary","訪問順") + " · " + chosen.map(nameOf).join(" → "),
      t("Transport","交通手段") + " · " + transport.value,
      t("Guide","ガイド") + " · " + guide.value,
      notes.value.trim() && t("Requests","ご要望") + " · " + notes.value.trim()
    ].filter(Boolean).join("\n");
    byId("summary").textContent = summary;
    result.hidden = false;
    result.focus();
    const link = await inquiryButton("custom-tour", summary, language).catch(() => null);
    if (version !== revision) return;
    byId("send").replaceChildren(link || t(
      "WhatsApp is unavailable. You can copy the summary above.",
      "WhatsAppは現在利用できません。上の内容をコピーして保存できます。"));
  };
  refresh();
}

init().catch(failed);
