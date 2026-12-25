import { loadData } from "./data-loader.js";
import { language } from "./language.js";
import { inquiryLink } from "./whatsapp.js";
import { revealOnScroll } from "./utilities.js";

const grid = document.querySelector("#safaris");
const filters = document.querySelector("#safari-filters");
const ja = language === "ja";
const t = (en, jp) => ja ? jp : en;

function add(parent, tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

function list(parent, items, ordered = false) {
  const ul = add(parent, ordered ? "ol" : "ul");
  items.forEach(item => add(ul, "li", item));
}

async function cardFor(item) {
  const card = document.createElement("article");
  card.className = "card offer";
  card.dataset.reveal = "";
  card.id = item.slug;
  const name = item.name[language];
  const photo = add(card, "div", "", "offer-photo");
  const img = add(photo, "img");
  img.alt = item.alt[language];
  img.loading = "lazy";
  img.decoding = "async";
  if (item.imageSmall && item.imageWidth) {
    img.sizes = "(min-width: 74rem) 24rem, (min-width: 47rem) 44vw, 90vw";
    img.srcset = new URL("../../" + item.imageSmall, import.meta.url) + " 480w, " +
      new URL("../../" + item.image, import.meta.url) + " " + item.imageWidth + "w";
  }
  img.src = new URL("../../" + item.image, import.meta.url);
  add(card, "small", item.category[language], "safari-type");
  add(card, "h3", name);
  add(card, "strong", item.location[language], "park");
  const times = [];
  if (item.duration) times.push(t("Total: ", "全行程：") + item.duration[language]);
  if (item.safariDuration) times.push(t("Safari: ", "サファリ：") + item.safariDuration[language]);
  add(card, "small", times.join(" · "));
  add(card, "p", item.description[language]);
  list(card, item.highlights[language].slice(0, 2));
  const price = Number.isFinite(item.price) && item.price > 0
    ? item.currency + " " + item.price.toLocaleString("en-US")
    : t("Contact for Price", "料金はお問い合わせください");
  add(card, "strong", price, "offer-price");
  add(card, "small", t("Accommodation not included.", "宿泊費は含まれません。"));
  const details = add(card, "details");
  const summary = add(details, "summary", t("View Details", "詳細を見る"));
  summary.setAttribute("aria-label", summary.textContent + " · " + name);
  add(details, "p", t("Pickup: ", "お迎え：") + item.pickupLocation[language]);
  add(details, "h4", t("Suggested itinerary", "モデルコース"));
  list(details, item.itinerary[language], true);
  add(details, "h4", t("Highlights", "見どころ"));
  list(details, item.highlights[language]);
  for (const [field, label, fallback] of [
    ["inclusions", t("Inclusions", "料金に含まれるもの"), t("Please inquire for confirmed inclusions", "料金に含まれる内容はお問い合わせください。")],
    ["exclusions", t("Exclusions", "料金に含まれないもの"), t("Please inquire for confirmed exclusions", "別途必要な費用はお問い合わせください。")]
  ]) {
    add(details, "h4", label);
    const items = item[field]?.[language];
    if (items?.length) list(details, items);
    else add(details, "p", fallback);
  }
  const message = t(
    `Hello Sakura Travel!\n\nI am interested in the ${name}.\n\nPlease send me the price, availability, inclusions and additional information.\n\nThank you.`,
    `サクラトラベル様\n\n「${name}」を検討しています。料金、空き状況、料金に含まれるものなど、詳しい内容を教えていただけますか。\n\nよろしくお願いいたします。`
  );
  const url = await inquiryLink("safari-packages", "", language, message);
  if (url) {
    const link = add(card, "a", t("Ask Price on WhatsApp", "WhatsAppで料金を問い合わせる"), "button button--whatsapp");
    link.href = url;
    link.dataset.service = "safari-packages";
    link.setAttribute("aria-label", link.textContent + " · " + name);
  }
  return card;
}

async function init() {
  const items = (await loadData("safari-packages")).filter(item => item.active);
  const cards = await Promise.all(items.map(cardFor));
  grid.replaceChildren(...cards);
  filters.hidden = false;
  filters.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    for (const tab of filters.querySelectorAll("button")) tab.setAttribute("aria-pressed", String(tab === button));
    const filter = button.value;
    cards.forEach((card, i) => {
      const category = items[i].category.en;
      const flexible = category === "Half-Day or Full-Day Safari";
      card.hidden = !!filter && category !== filter && !(flexible && ["Half-Day Safari", "Full-Day Safari"].includes(filter));
    });
    const count = cards.filter(card => !card.hidden).length;
    document.querySelector("#safari-count").textContent = t(count + (count === 1 ? " safari" : " safaris"), count + "件");
  });
  revealOnScroll(grid);
}

init().catch(console.warn);
