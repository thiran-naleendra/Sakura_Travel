import { inquiryLink } from "./whatsapp.js";
import { language } from "./language.js";
import { trackInquiry } from "./analytics.js";
import { loadData } from "./data-loader.js";
import { prepare, card, catalog, fields, options, t, local, money, estimate } from "./service-inquiry.js";

async function init() {
  const [routes, fleet] = await Promise.all([loadData("airport-transfers"), loadData("vehicles")]);
  const { direction, vehicle, passengers, origin, destination } = fields;
  const vehicles = fleet.filter(v => v.active && local(v.title) && Number.isInteger(v.capacity) && v.capacity > 0);
  const car = routes.find(row => row.active && row.vehicleId === "private-car");
  const choices = [...vehicles];
  if (car && !choices.some(v => v.id === car.vehicleId)) {
    choices.push({ id: car.vehicleId, title: car.vehicle, capacity: null });
  }
  if (vehicles.length) catalog.replaceChildren();
  for (const v of vehicles) {
    card(local(v.title), v.capacity + t(" passengers", "名まで"), local(v.description));
  }

  const normalize = text => text.trim().toLowerCase();
  await prepare(() => {
    const pickup = direction.value === "pickup";
    origin.placeholder = pickup ? t("Airport or terminal","空港・ターミナル") : t("Hotel or address","ホテル・住所");
    destination.placeholder = pickup ? t("Hotel or address","ホテル・住所") : t("Airport or terminal","空港・ターミナル");
    destination.setCustomValidity(origin.value && normalize(origin.value) === normalize(destination.value)
      ? t("Choose a different destination.","乗車地と異なる目的地をご入力ください。") : "");
    options(vehicle, choices.filter(v => v.capacity === null || v.capacity >= passengers.valueAsNumber));

    // Only quote a unique active fare for this exact route and vehicle.
    const fares = routes.filter(row => row.active && (row.direction || row.slug) === direction.value
      && [row.origin?.en, row.origin?.ja, local(row.origin), ...(row.originAliases || [])].filter(Boolean).map(normalize).includes(normalize(origin.value))
      && [row.destination?.en, row.destination?.ja, local(row.destination)].filter(Boolean).map(normalize).includes(normalize(destination.value))
      && (row.vehicleId ? row.vehicleId === vehicle.value : row.flatRate === true));
    const fare = fares.length === 1 && fares[0];
    const price = fare && money(fare.price, fare.currency);
    estimate.textContent = price && formValid() ? t("Estimated transfer fare · ","送迎概算料金 · ") + price : "";
  });
}

function formValid() {
  return [fields.origin, fields.destination, fields.passengers, fields.bags, fields.date]
    .every(input => input.validity.valid);
}

init().catch(console.warn);

async function customQuote() {
  const form = document.querySelector("#custom-quote");
  const status = form.querySelector("[role=status]");
  const controls = form.elements;
  const unavailable = t("WhatsApp quotes are currently unavailable.", "現在、WhatsAppでのお見積もりはご利用いただけません。");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const lines = [];
    for (const input of controls) {
      if (!input.name || !input.value.trim()) continue;
      const label = input.labels[0].querySelector("span").textContent.replace(/ \(optional\)|（任意）/g, "");
      lines.push(label + t(": ", "：") + input.value.trim());
    }
    const message = [
      t("Hello Sakura Travel!", "サクラトラベル様"),
      t("I would like to request a custom airport transfer.", "以下の内容で専用車送迎を希望します。"),
      lines.join("\n"),
      t("Please provide a quotation and confirm availability.", "お見積もりと空き状況を教えていただけますか。"),
      t("Thank you.", "よろしくお願いいたします。")
    ].join("\n\n");
    const href = await inquiryLink("airport-transfers", "", language, message);
    if (!href) {
      status.textContent = unavailable;
      return;
    }
    trackInquiry("airport-transfers");
    location.assign(href);
  });

  status.textContent = unavailable;
  const routes = await loadData("airport-transfers");
  const service = routes.find(row => row.id === "custom-transfer");
  if (!service?.enabled) {
    document.querySelector("#custom-transfer").hidden = true;
    document.querySelector('a[href="#custom-transfer"]').hidden = true;
    return;
  }
  document.querySelector("#custom-heading").textContent = local(service.title);
  document.querySelector("#custom-description").textContent = local(service.description);
  document.querySelector("#custom-transfer img").src = new URL("../../" + service.image, import.meta.url);
  for (const [select, values] of [[controls.transferType, service.transferTypes], [controls.vehicleType, service.vehicleTypes]]) {
    select.replaceChildren(...values.map(value => new Option(local(value))));
  }
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  controls.travelDate.min = today.toISOString().slice(0,10);
  form.addEventListener("input", () => {
    const same = controls.pickup.value.trim().toLowerCase() === controls.dropoff.value.trim().toLowerCase();
    controls.dropoff.setCustomValidity(same ? t("Choose a different destination.", "乗車地と異なる目的地をご入力ください。") : "");
  });
  if (await inquiryLink("airport-transfers", "", language)) {
    status.textContent = "";
    form.querySelector("fieldset").disabled = false;
  }
}

customQuote().catch(console.warn);
