import { loadData } from "./data-loader.js";
import { language } from "./language.js";
import { inquiryButton } from "./whatsapp.js";
import { duration, updateTour } from "./tours.js";

const ja = language === "ja";
const panel = document.querySelector("#route");

function list(id, entries) {
  if (!entries?.length) return;
  const ul = document.createElement("ul");
  for (const text of entries) {
    const item = document.createElement("li");
    item.textContent = text;
    ul.append(item);
  }
  document.getElementById(id).replaceChildren(ul);
}

async function showRoute(tour) {
  const { createMap } = await import("./leaflet.js");
  const { L, map } = await createMap(panel);
  const options = { color: "#123D3A", weight: 4 };
  const preview = L.polyline(tour.previewStops, { ...options, dashArray: "6 8" }).addTo(map);
  const labels = document.querySelectorAll(".timeline h3");
  tour.previewStops.forEach((point, index) => {
    const marker = L.circleMarker(point, { ...options, radius: 7, fillOpacity: 1, fillColor: "#E8A1B0" });
    marker.addTo(map).bindTooltip((index + 1) + ". " + labels[index].textContent);
  });
  map.fitBounds(preview.getBounds(), { padding: [30,30], maxZoom: 15 });

  const route = (await loadData("routes")).find(row => row.active && row.tourId === tour.id);
  if (!route?.geojson) return;
  const response = await fetch(new URL("../../" + route.geojson, import.meta.url));
  if (!response.ok) return;
  const line = L.geoJSON(await response.json(), {
    filter: feature => ["LineString", "MultiLineString"].includes(feature.geometry?.type)
      && !feature.properties?.illustrative,
    style: options
  });
  if (!line.getBounds().isValid()) return;
  preview.remove();
  line.addTo(map);
  map.fitBounds(line.getBounds(), { padding: [30,30] });
  document.querySelector("#route-note").textContent = ja ? "ツアールート" : "Tour route";
}

async function init() {
  const article = document.querySelector("article[data-tour]");
  const tour = (await loadData("tours")).find(item => item.id === article.dataset.tour);
  if (!tour) return;
  updateTour(article.querySelector("aside"), tour);
  if (tour.active) {
    for (const key of ["included", "excluded"]) list(key, tour[key]?.[language]);
    loadData("vehicles").then(rows => {
      const vehicles = rows.filter(row => row.active && tour.vehicleIds.includes(row.id));
      list("vehicles", vehicles.map(row => row.title[language] +
        (row.capacity ? " · " + row.capacity + (ja ? "名" : " seats") : "")));
    }).catch(console.warn);
  }
  const detail = [article.querySelector("h1").textContent, duration(tour),
    article.querySelector(".stops").textContent].join(" · ");
  inquiryButton("tours", detail, language).then(button => {
    if (button) document.querySelector("#inquiry").replaceChildren(button);
  }).catch(console.warn);

  const start = () => showRoute(tour).catch(console.warn);
  if (!window.IntersectionObserver) return start();
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    start();
  }, { rootMargin: "350px" });
  observer.observe(panel);
}

init().catch(console.warn);
