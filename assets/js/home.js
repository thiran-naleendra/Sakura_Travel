import { language } from "./language.js";

import { afterPaint } from "./utilities.js";

const ja = language === "ja";
const dialog = document.querySelector("dialog");
for (const link of document.querySelectorAll('header a[href^="#"]')) {
  link.removeAttribute("aria-current");
  link.addEventListener("click", () => {
    const menu = document.querySelector(".menu-toggle");
    if (menu && !menu.hidden) menu.click();
  });
}

const inquiryControls = document.querySelectorAll(".inquiry");
for (const button of inquiryControls) {
  button.addEventListener("click", () => dialog.showModal());
}

afterPaint(async () => {
  const [{ inquiryButton }, { loadData }] = await Promise.all([
    import("./whatsapp.js"), import("./data-loader.js")
  ]);
  for (const button of inquiryControls) {
    inquiryButton("custom-tour", "", language).then(link => {
      if (!link) return;
      link.classList.add("inquiry");
      link.replaceChildren(...button.childNodes);
      button.replaceWith(link);
    }).catch(console.warn);
  }
  
  loadData("reviews").then(records => {
    const reviews = records.filter(item => item.active && item.verified && item.text?.[language]);
    if (!reviews.length) return;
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

// Approximate town centers until editorial coordinates are supplied.
const centers = { mirissa: [5.95,80.46], ella: [6.87,81.05], sigiriya: [7.96,80.76], galle: [6.03,80.22] };
const panel = document.querySelector("#map");

async function showMap() {
  const { loadData } = await import("./data-loader.js");
  const { createMap } = await import("./leaflet.js");
  const [places, { L, map }] = await Promise.all([loadData("destinations"), createMap(panel, true)]);
  const points = [];
  for (const card of document.querySelectorAll("[data-place]")) {
    const place = places.find(item => item.slug === card.dataset.place);
    if (!place) continue;
    const coords = [place.latitude, place.longitude];
    const point = coords.every(Number.isFinite) ? coords : centers[place.slug];
    points.push(point);
    const link = document.createElement("a");
    link.href = card.href;
    link.textContent = place.title[language];
    const marker = L.marker(point, { alt: link.textContent }).addTo(map).bindPopup(link);
    card.addEventListener("mouseenter", () => marker.openPopup());
  }
  map.fitBounds([[5.85,79.6],[9.85,81.95], ...points], { padding: [12,12] });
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
