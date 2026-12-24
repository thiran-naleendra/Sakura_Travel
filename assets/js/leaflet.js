import { localizeMap } from "./language.js";

// Called by each map's visibility observer, never during normal page startup.
export async function createMap(panel, preview = false, island = false) {
  const base = new URL("../vendor/leaflet/", import.meta.url);
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("leaflet.css", base);
  const script = document.createElement("script");
  script.src = new URL("leaflet.js", base);
  await Promise.all([style, script].map(asset => new Promise((resolve, reject) => {
    asset.onload = resolve;
    asset.onerror = reject;
    document.head.append(asset);
  })));

  const L = window.L;
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel.replaceChildren();
  const map = L.map(panel, {
    scrollWheelZoom: false,
    ...(island && { zoomSnap: 0.1, zoomDelta: 0.5, maxZoom: 12 }),
    dragging: !preview || !L.Browser.mobile,
    zoomAnimation: motion,
    fadeAnimation: motion,
    markerZoomAnimation: motion
  });
  localizeMap(map);
  if (!island) L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  return { L, map };
}
