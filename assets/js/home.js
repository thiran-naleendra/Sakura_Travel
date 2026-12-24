import { language } from "./language.js";
import { afterPaint } from "./utilities.js";
import { loadData } from "./data-loader.js";
import { inquiryLink } from "./whatsapp.js";

const ja = language === "ja";
const t = (en, jp) => ja ? jp : en;
const dialog = document.querySelector("#photos dialog");
for (const link of document.querySelectorAll(".gallery a")) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || !dialog.showModal) return;
    event.preventDefault();
    const image = dialog.querySelector("img");
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    dialog.querySelector("#caption").textContent = image.alt;
    dialog.showModal();
  });
}
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

afterPaint(() => {
  inquiryLink("custom-tour", "", language).then(url => {
    if (!url) return;
    for (const link of document.querySelectorAll(".inquiry")) {
      link.href = url;
      link.dataset.service = "custom-tour";
    }
    const number = new URL(url).pathname.slice(1).replace(/^(94)(\d{2})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
    document.querySelector(".number").textContent = "WhatsApp · " + number;
  }).catch(console.warn);

  loadData("tours").then(tours => {
    for (const label of document.querySelectorAll("[data-tour]")) {
      const tour = tours.find(item => item.slug === label.dataset.tour);
      if (tour?.active && tour.price > 0 && tour.currency) label.textContent = tour.currency + " " + tour.price.toLocaleString("en-US");
    }
  }).catch(console.warn);
  loadData("airport-transfers").then(rows => {
    const car = rows.find(item => item.active && item.id === "airport-pickup" && item.vehicleId === "private-car");
    if (car?.price > 0) document.querySelector('[data-fare="airport"]').textContent =
      t("Airport to Mirissa private car: ", "空港からミリッサまで専用車：") + car.currency + " " + car.price.toLocaleString("en-US");
  }).catch(console.warn);
  loadData("tuk-tuks").then(rows => {
    const tuk = rows.find(item => item.active && item.dailyRate > 0);
    if (tuk) document.querySelector('[data-fare="tuk"]').textContent =
      t("From ", "1日 ") + tuk.currency + " " + tuk.dailyRate.toLocaleString("en-US") + t(" per day", "〜");
  }).catch(console.warn);
  loadData("reviews").then(records => {
    const reviews = records.filter(item => item.active && item.verified && item.text?.[language]);
    if (!reviews.length) return;
    document.querySelector("#reviews").parentElement.hidden = false;
    document.querySelector("#reviews").replaceChildren(...reviews.map(item => {
      const quote = document.createElement("blockquote");
      quote.textContent = item.text[language];
      return quote;
    }));
  }).catch(console.warn);
});

const scenes = [
  [3, "Coconut Tree Hill, Mirissa", "ココナッツツリーヒル、ミリッサ"],
  [23, "Hill country railway, Ella", "エッラの高原鉄道"],
  [0, "Mirissa coast", "ミリッサの海岸"]
];
let current = 0;
const photo = document.querySelector("#scene");
document.querySelectorAll(".slider button").forEach((button, index) => {
  button.addEventListener("click", () => {
    current = (current + (index ? 1 : -1) + scenes.length) % scenes.length;
    const scene = scenes[current];
    const url = new URL("../images/hero/home-" + scene[0], import.meta.url);
    photo.parentElement.firstElementChild.srcset = url + "-portrait.avif";
    photo.previousElementSibling.srcset = [800, 1280, 1920]
      .map(width => url + "-" + width + ".avif " + width + "w").join(", ");
    photo.srcset = url + "-sm.webp 800w, " + url + ".webp 1920w";
    photo.src = url + ".webp";
    photo.alt = scene[ja ? 2 : 1];
    document.querySelector(".slider span").textContent = photo.alt;
  });
});

const panel = document.querySelector("#map");
const fallback = document.querySelector("#map-list");
async function showMap() {
  const { createMap } = await import("./leaflet.js");
  const places = await loadData("destinations");
  const { L, map } = await createMap(panel, true);
  // Keep the guides in place until the visible tiles have actually loaded.
  map.eachLayer(layer => {
    if (!(layer instanceof L.TileLayer)) return;
    layer.on("load", () => {
      const tiles = [...layer.getContainer().querySelectorAll("img")];
      const ready = tiles.length > 0 && tiles.every(tile => tile.naturalWidth > 0);
      panel.classList.toggle("ready", ready);
      fallback.hidden = ready;
    });
  });
  for (const card of document.querySelectorAll("[data-place]")) {
    const place = places.find(item => item.slug === card.dataset.place);
    if (!place || ![place.latitude, place.longitude].every(Number.isFinite)) continue;
    const link = document.createElement("a");
    link.href = card.href;
    link.textContent = place.title[language];
    const marker = L.marker([place.latitude, place.longitude], { alt: link.textContent }).addTo(map).bindPopup(link);
    card.addEventListener("mouseenter", () => marker.openPopup());
  }
  const fit = () => {
    map.invalidateSize({ pan: false });
    map.fitBounds([[5.85,79.55],[9.85,81.95]], { padding: [14,14], animate: false });
  };
  fit();
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(panel);
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    showMap().catch(console.warn);
  }, { rootMargin: "400px" });
  observer.observe(panel);
} else {
  showMap().catch(console.warn);
}
