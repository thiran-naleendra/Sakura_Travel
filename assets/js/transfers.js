import { loadData } from "./data-loader.js";
import { prepare, card, catalog, fields, options, t, local, money, estimate } from "./service-inquiry.js";

async function init() {
  const [routes, fleet] = await Promise.all([loadData("airport-transfers"), loadData("vehicles")]);
  const { direction, vehicle, passengers, origin, destination } = fields;
  const vehicles = fleet.filter(v => v.active && local(v.title) && Number.isInteger(v.capacity) && v.capacity > 0);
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
    options(vehicle, vehicles.filter(v => v.capacity >= passengers.valueAsNumber));

    // Only quote a unique active fare for this exact route and vehicle.
    const fares = routes.filter(row => row.active && (row.direction || row.slug) === direction.value
      && local(row.origin) && normalize(local(row.origin)) === normalize(origin.value)
      && local(row.destination) && normalize(local(row.destination)) === normalize(destination.value)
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
