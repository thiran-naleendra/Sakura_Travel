import { createMap } from "./leaflet.js";
import { loadData } from "./data-loader.js";
import { language } from "./language.js";

const t = (en, ja) => language === "ja" ? ja : en;
const coords = place => [place.latitude, place.longitude];
const root = new URL("../../", import.meta.url);

async function geometry(path) {
  const response = await fetch(new URL(path, root));
  if (!response.ok) throw new Error("Unavailable map data: " + path);
  return response.json();
}

function pin(place, number) {
  const node = document.createElement("div");
  node.className = "blossom " + place.slug;
  const flower = document.createElement("span");
  flower.className = "petals";
  flower.innerHTML = '<svg viewBox="-21 -21 42 42" aria-hidden="true">' +
    [0,72,144,216,288].map(angle =>
      '<path transform="rotate(' + angle + ')" d="M0 2Q-14 -9 -4 -20L0 -16L4 -20Q14 -9 0 2Z"/>'
    ).join("") + '<circle r="4" fill="#fff6d6"/></svg>';
  if (number) {
    flower.classList.add("numbered");
    const digit = document.createElementNS("http://www.w3.org/2000/svg", "text");
    digit.setAttribute("text-anchor", "middle");
    digit.setAttribute("y", "5");
    digit.textContent = number;
    flower.querySelector("svg").append(digit);
  }
  const name = document.createElement("span");
  name.className = "place-label";
  name.textContent = place.title[language];
  if (place.slug === "mirissa") {
    const home = document.createElement("b");
    home.textContent = t("Our Home", "私たちの拠点");
    name.append(home);
  }
  node.append(flower, name);
  return node;
}

function popup(place, card) {
  const box = document.createElement("div");
  const photo = document.createElement("img");
  photo.src = card?.querySelector("img").src ||
    new URL("assets/images/destinations/" + place.slug + ".webp", root);
  photo.alt = card?.querySelector("img").alt || place.title[language];
  const name = document.createElement("strong");
  name.textContent = place.title[language];
  const text = document.createElement("p");
  text.textContent = place.description[language];
  const link = document.createElement("a");
  link.href = place.path;
  link.textContent = t("Explore Destination →", "観光地を見る →");
  box.append(photo, name, text, link);
  return box;
}

export async function showIsland(panel) {
  const [boundary, places, routes] = await Promise.all([
    geometry("assets/maps/sri-lanka.geojson"), loadData("destinations"), loadData("routes")
  ]);
  const { L, map } = await createMap(panel, false, true);
  const island = L.geoJSON(boundary, {
    interactive: false,
    style: { color: "#123D3A", weight: 1.8, fillColor: "#E2E8D9", fillOpacity: 1 },
    attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>'
  }).addTo(map);
  const bounds = island.getBounds();
  if (!bounds.isValid()) throw new Error("Empty island boundary");
  const cards = new Map([...document.querySelectorAll(".spots [data-place]")].map(a => [a.dataset.place, a]));
  const bySlug = new Map(places.map(place => [place.slug, place]));
  const markers = new Map();
  const select = document.querySelector("#island-route");
  const note = document.querySelector("#route-note");
  for (const route of routes.sort((a,b) => a.stops.length - b.stops.length)) {
    const days = Number(route.id.split("-")[1]);
    select.add(new Option(t(days + "-Day Tour", days + "日間ツアー"), route.id));
  }
  const pathLayer = L.layerGroup().addTo(map);
  const points = L.layerGroup().addTo(map);
  function fit() {
    map.invalidateSize({ pan: false });
    map.setMinZoom(0);
    map.fitBounds(bounds, { paddingTopLeft: [40,30], paddingBottomRight: [40,68], animate: false });
    map.setMinZoom(map.getZoom());
    panel.classList.remove("zoomed");
    map.setMaxBounds(bounds.pad(0.75));
  }
  map.on("zoomend", () => panel.classList.toggle("zoomed", map.getZoom() > map.getMinZoom() + 1));
  for (const [slug, card] of cards) {
    const highlight = on => markers.get(slug)?.getElement()?.classList.toggle("lit", on);
    card.addEventListener("mouseenter", () => highlight(true));
    card.addEventListener("mouseleave", () => highlight(false));
    card.addEventListener("focus", () => highlight(true));
    card.addEventListener("blur", () => highlight(false));
  }
  let revision = 0;
  async function draw() {
    const version = ++revision;
    map.closePopup();
    points.clearLayers();
    markers.clear();
    pathLayer.clearLayers();
    const route = routes.find(item => item.id === select.value);
    const stops = route?.stops || [];
    note.textContent = "";
    if (route) {
      L.polyline(stops.map(slug => coords(bySlug.get(slug))), {
        color: route.color, weight: 3, dashArray: "5 6", interactive: false
      }).addTo(pathLayer);
      note.textContent = t("Illustrative route only. Actual roads may differ.", "概略ルートです。実際の道路とは異なります。");
    }
    for (const slug of new Set([...cards.keys(), ...stops])) {
      const place = bySlug.get(slug);
      const card = cards.get(slug);
      const number = stops.indexOf(slug) + 1;
      const icon = L.divIcon({
        className: "island-pin" + (route && !number ? " secondary-pin" : ""),
        html: pin(place, number), iconSize: [28,28], popupAnchor: [0,-12]
      });
      const marker = L.marker(coords(place), { icon, title: place.title[language], riseOnHover: true })
        .addTo(points).bindPopup(() => popup(place, card), {
          maxWidth: 206, minWidth: 190, className: "place-popup", autoPanPadding: [12,16]
        });
      markers.set(slug, marker);
      marker.getElement().setAttribute("aria-label", (number ? number + ". " : "") + place.title[language]);
      for (const event of ["popupopen","popupclose"]) {
        marker.on(event, () => {
          card?.classList.toggle("chosen", event === "popupopen");
          marker.getElement()?.classList.toggle("chosen", event === "popupopen");
        });
      }
    }
    if (version > 1) fit();
    if (!route?.active || !route.geojson) return;
    const data = await geometry(route.geojson);
    if (version !== revision) return;
    const actual = L.geoJSON(data, {
      filter: feature => ["LineString","MultiLineString"].includes(feature.geometry?.type)
        && !feature.properties?.illustrative,
      style: { color: route.color, weight: 3, interactive: false }
    });
    if (actual.getBounds().isValid()) {
      pathLayer.clearLayers();
      actual.addTo(pathLayer);
      note.textContent = t("Tour route", "ツアールート");
    }
  }
  select.parentElement.hidden = false;
  fit();
  await draw();
  panel.classList.add("ready");
  document.querySelector("#map-list").hidden = true;
  select.addEventListener("change", () => draw().catch(console.warn));
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(panel);
}
