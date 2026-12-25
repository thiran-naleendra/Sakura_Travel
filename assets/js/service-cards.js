import { loadData } from "./data-loader.js";
import { language } from "./language.js";
import { inquiryLink } from "./whatsapp.js";
import { revealOnScroll } from "./utilities.js";


const ja = language === "ja";
const local = value => value?.[language] ?? value;
const text = (en, jp) => ja ? jp : en;

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function message(item, rate, service) {
  const name = local(item.title);
  const hello = text("Hello Sakura Travel! ", "こんにちは。");
  switch (service) {
    case "bike-rental":
      return hello + text("I would like to know the daily rental price and availability of the " + name + ".",
        name + "の1日あたりのレンタル料金と空き状況を教えてください。");
    case "tuk-tuk-rental":
      return hello + text("I am interested in renting a tuk-tuk" + (rate ? " for " + rate + " per day" : "") + ". Please confirm availability.",
        (rate ? "1日" + rate + "で" : "") + "トゥクトゥクを借りたいです。空き状況を教えてください。");
    case "airport-transfers":
      return hello + text("I would like to arrange a " + local(item.vehicle) + " transfer from " + local(item.origin) + " to " + local(item.destination) + (rate ? " for " + rate : "") + ".",
        local(item.origin) + "から" + local(item.destination) + "までの" + local(item.vehicle) + (rate ? "（" + rate + "）" : "") + "を手配したいです。");
    default:
      return hello + text("Please send me details and prices for your " + name + " tour.",
        name + "の内容と料金を教えてください。");
  }
}

async function renderOffer(item, labels, service) {
  const card = element("article", "", "card offer");
  card.dataset.reveal = "";
  const frame = element("div", "", "offer-photo");
  const pending = () => {
    frame.textContent = labels.photoPending;
    if (item.reference) {
      const ref = element("a", text("View Yamaha model ↗", "ヤマハの車種を見る ↗"));
      ref.href = item.reference;
      frame.append(ref);
    }
  };
  if (item.image) {
    const img = new Image();
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = local(item.alt) || local(item.title);
    img.onerror = pending;
    img.src = new URL("../../" + item.image, import.meta.url);
    frame.append(img);
  } else pending();
  card.append(frame, element("h3", local(item.title)), element("p", local(item.description)));
  if (item.path) {
    const link = element("a", text("Suggested itinerary →","モデルコースを見る →"));
    link.href = item.path;
    card.append(link);
  }
  const details = {
    departure: text("Departure","出発地"), departureTime: text("Departure time","出発時刻"),
    highlights: text("Highlights","見どころ"), itinerary: text("Itinerary","行程"),
    included: text("Included","料金に含まれるもの"), excluded: text("Excluded","料金に含まれないもの"),
    conditions: text("Rental conditions","貸出条件")
  };
  if (item.durationMinutes) card.append(element("p", item.durationMinutes + text(" minutes","分")));
  for (const [key, label] of Object.entries(details)) {
    let value = local(item[key]);
    if (key === "excluded" && item.excluded?.en.includes("Accommodation")) {
      value = [text("Accommodation not included.", "宿泊費は含まれません。"), ...value.slice(1)];
    }
    if (!value?.length && !["included","excluded"].includes(key)) continue;
    if (!value?.length && service !== "whale-watching") continue;
    if (!value?.length) value = text("Please confirm with us.","お問い合わせください。");
    card.append(element("h4", label));
    if (Array.isArray(value)) {
      const ul = element("ul");
      value.forEach(line => ul.append(element("li",line)));
      card.append(ul);
    } else card.append(element("p",value));
  }
  const daily = "dailyRate" in item;
  const price = daily ? item.dailyRate : item.price;
  const rate = Number.isFinite(price) && price > 0 ? "LKR " + price.toLocaleString("en-US") : "";
  card.append(element("strong", rate ? rate + (daily ? labels.perDay : "") : labels.contactPrice, "offer-price"));
  if (item.weeklyRate > 0) card.append(element("p","LKR " + item.weeklyRate.toLocaleString("en-US") + text(" / week"," / 週")));
  const href = await inquiryLink(service, "", language, message(item, rate, service));
  if (href) {
    const link = element("a",rate ? labels.inquire : labels.askPrice,"button button--whatsapp");
    link.href = href;
    link.dataset.service = service;
    link.setAttribute("aria-label",link.textContent + " · " + local(item.title));
    card.append(link);
  }
  return card;
}

async function init(section) {
  const service = section.dataset.service || document.body.dataset.service;
  const [items, labels] = await Promise.all([loadData(section.dataset.offers), loadData("languages/" + language)]);
  const cards = await Promise.all(items.filter(item => item.active).map(item => renderOffer(item, labels, service)));
  const hero = items.find(item => item.active && item.hero)?.hero;
  if (hero && service === document.body.dataset.service) {
    const image = document.querySelector(".cover img");
    image.src = new URL("../../" + hero.image, import.meta.url);
    image.alt = local(hero.alt);
  }
  section.replaceChildren(...cards);
  revealOnScroll(section);
}

document.querySelectorAll("[data-offers]").forEach(section => init(section).catch(console.warn));
