import { loadData } from "./data-loader.js";
import { language } from "./language.js";

loadData("settings").then(settings => {
  const ja = language === "ja";
  if (typeof settings.whatsapp === "string" && /^[1-9]\d{6,14}$/.test(settings.whatsapp)) {
    const link = document.createElement("a");
    const message = ja ? "スリランカ旅行について相談したいです。" : "Hello Sakura Travel, I would like help planning my Sri Lanka trip.";
    link.href = "https://wa.me/" + settings.whatsapp + "?text=" + encodeURIComponent(message);
    link.dataset.service = "contact";
    link.className = "button button--whatsapp";
    link.textContent = ja ? "WhatsAppで相談" : "Contact on WhatsApp";
    document.getElementById("direct").replaceChildren(link);
  }
  if (settings.googleMapsUrl) {
    const url = new URL(settings.googleMapsUrl);
    if (url.protocol !== "https:" || !["maps.app.goo.gl", "www.google.com", "maps.google.com", "google.com"].includes(url.hostname)) return;
    const pin = document.getElementById("pin");
    pin.href = url.href;
    pin.textContent = ja ? "Google マップで事業所を見る ↗" : "View Sakura Travel on Google Maps ↗";
    document.getElementById("pin-note").remove();
  }
}).catch(console.warn);
