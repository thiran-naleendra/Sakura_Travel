import { loadData } from "./data-loader.js";
import { language } from "./language.js";

export const t = (en, ja) => language === "ja" ? ja : en;
export const nameOf = place => place.title[language];
export const describe = place => place.description[language];
export const byId = id => document.getElementById(id);
export const failed = () => { byId("error").hidden = false; };

export async function catalog() {
  const [places, routes] = await Promise.all([loadData("destinations"), loadData("routes")]);
  const index = new Map(places.map(place => [place.slug, place]));
  const stops = route => route.stops.map(slug => index.get(slug));
  return { places, routes: routes.sort((a, b) => a.stops.length - b.stops.length), stops };
}

const paths = new Map();
function geometry(path) {
  if (!paths.has(path)) {
    paths.set(path, fetch(new URL("../../" + path, import.meta.url))
      .then(response => response.ok ? response.json() : null)
      .catch(() => null));
  }
  return paths.get(path);
}

export function islandMap() {
  const panel = byId("island");
  const caption = byId("caption");
  let map, layer, L, selection;
  const markers = new Map();

  async function draw() {
    const snapshot = selection;
    const { places, route, numbered } = snapshot;
    const color = route?.color || "#123D3A";
    const points = places.map(place => [place.latitude, place.longitude]);
    layer.clearLayers();
    markers.clear();
    panel.style.setProperty("--route", color);
    const fit = bounds => map.fitBounds(bounds, { padding: [32,32], maxZoom: 12, animate: false });
    fit(numbered && points.length ? points : [[5.85,79.5],[9.9,81.95]]);
    places.forEach((place, i) => {
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = nameOf(place);
      popup.append(title, document.createElement("br"), describe(place));
      const icon = L.divIcon({
        className: "pin", iconSize: [30,30], html: numbered ? String(i + 1) : "●"
      });
      const marker = L.marker(points[i], { icon, title: nameOf(place) }).bindPopup(popup).addTo(layer);
      marker.getElement().setAttribute("aria-label", nameOf(place));
      markers.set(place.slug, marker);
    });
    caption.textContent = t("Approximate destination locations.","各地点のおおよその位置です。");
    if (!numbered || points.length < 2) return;
    caption.textContent = t("Illustrative route only. Straight lines do not follow roads.",
      "概略図です。地点を結ぶ直線は実際の道路経路ではありません。");
    const preview = L.polyline(points, { color, weight: 4, dashArray: "7 7" }).addTo(layer);
    if (!route?.active || !route.geojson) return;
    const data = await geometry(route.geojson);
    if (selection !== snapshot || !data) return;
    const actual = L.geoJSON(data, {
      filter: feature => ["LineString","MultiLineString"].includes(feature.geometry?.type)
        && !feature.properties?.illustrative,
      style: { color, weight: 5 }
    });
    if (!actual.getBounds().isValid()) return;
    preview.remove();
    actual.addTo(layer);
    fit(actual.getBounds().extend(L.latLngBounds(points)));
    caption.textContent = t("Route from the supplied GeoJSON.","提供されたGeoJSONのルートです。");
  }

  async function start() {
    try {
      const { createMap } = await import("./leaflet.js");
      ({ L, map } = await createMap(panel));
      layer = L.layerGroup().addTo(map);
      geometry("assets/maps/sri-lanka.geojson").then(data => {
        if (data) L.geoJSON(data, {
          filter: f => ["Polygon","MultiPolygon"].includes(f.geometry?.type),
          interactive: false, style: { fill: false, color: "#123D3A", weight: 1 }
        }).addTo(map).bringToBack();
      });
      await draw();
    } catch (error) {
      caption.textContent = t("Map unavailable. You can still use the list.","地図を表示できません。リストは引き続き利用できます。");
      console.warn(error);
    }
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      start();
    });
    observer.observe(panel);
  } else start();

  return {
    show(places, numbered = false, route = null) {
      selection = { places: [...places], numbered, route };
      if (map) draw().catch(console.warn);
    },
    focus(place) {
      panel.scrollIntoView({ block: "nearest" });
      markers.get(place.slug)?.openPopup();
    }
  };
}
