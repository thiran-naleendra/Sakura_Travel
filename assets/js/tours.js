import { loadData } from "./data-loader.js";
import { language } from "./language.js";

const ja = language === "ja";
export const daysFor = tour => tour.days ?? tour.suggestedDays;
export function duration(tour) {
  const days = daysFor(tour);
  return days + (ja ? "日間" : days === 1 ? " day" : " days");
}

export function updateTour(element, tour) {
  element.querySelector("small").textContent = duration(tour);
  if (!tour.active || !Number.isFinite(tour.price) || !/^[A-Z]{3}$/.test(tour.currency)) return;
  const price = new Intl.NumberFormat(language, {
    style: "currency", currency: tour.currency, currencyDisplay: "code"
  }).format(tour.price);
  element.querySelector(".price").textContent = ja ? price + "〜" : "From " + price;
}

async function initListing(form) {
  const data = await loadData("tours");
  const cards = [...document.querySelectorAll(".package")];
  const groups = [...document.querySelectorAll("[data-group]")];
  const { category, duration: length } = form.elements;
  for (const card of cards) {
    const tour = data.find(item => item.id === card.dataset.tour);
    if (!tour) continue;
    updateTour(card, tour);
    card.dataset.days = daysFor(tour);
    const group = groups.find(section => section.dataset.group === (daysFor(tour) === 1 ? "day" : "multi"));
    if (!group.contains(card)) group.querySelector(".card-grid").append(card);
  }
  const options = new Map(data.map(tour => [daysFor(tour), duration(tour)]));
  for (const [days, label] of [...options].sort(([a], [b]) => a - b)) {
    length.add(new Option(label, days));
  }
  function filter() {
    let count = 0;
    for (const group of groups) {
      let visible = 0;
      for (const card of group.querySelectorAll(".package")) {
        card.hidden = Boolean((category.value && category.value !== group.dataset.group) ||
          (length.value && length.value !== card.dataset.days));
        if (!card.hidden) visible++;
      }
      group.hidden = !visible;
      count += visible;
    }
    form.querySelector("output").textContent = ja ? count + "件" : count + (count === 1 ? " tour" : " tours");
  }
  form.addEventListener("change", filter);
  form.addEventListener("reset", () => requestAnimationFrame(filter));
  form.hidden = false;
  filter();
}

const filters = document.querySelector("main > form");
if (filters) initListing(filters).catch(console.warn);
