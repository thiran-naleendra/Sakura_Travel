import { language } from "./language.js";
import { inquiryLink } from "./whatsapp.js";
import { trackInquiry } from "./analytics.js";

export const t = (en, ja) => language === "ja" ? ja : en;
export const local = value => typeof value === "string" ? value : value?.[language] || "";
export const form = document.getElementById("service-form");
export const fields = form.elements;
export const catalog = document.getElementById("catalog");
export const estimate = document.getElementById("estimate");

export function card(title, ...lines) {
  const item = document.createElement("article");
  item.className = "card";
  const heading = document.createElement("h3");
  heading.textContent = title;
  item.append(heading);
  for (const line of lines.filter(Boolean)) {
    const p = document.createElement("p");
    p.textContent = line;
    item.append(p);
  }
  catalog.append(item);
}

export function options(select, records) {
  const previous = select.value;
  select.replaceChildren(select.options[0], ...records.map(row => new Option(local(row.title), row.id)));
  if (records.some(row => row.id === previous)) select.value = previous;
}

export function money(amount, currency) {
  if (!Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(currency)) return "";
  if (Intl.supportedValuesOf && !Intl.supportedValuesOf("currency").includes(currency)) return "";
  return new Intl.NumberFormat(language, { style: "currency", currency, currencyDisplay: "code" }).format(amount);
}

export async function prepare(update) {
  const service = document.body.dataset.service;
  const status = document.getElementById("status");
  const button = form.querySelector('[type="submit"]');
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  for (const date of form.querySelectorAll('[type="date"]')) date.min = today.toISOString().slice(0,10);
  update();
  form.addEventListener("input", update);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    update();
    if (button.disabled || !form.reportValidity()) return;
    const lines = [];
    for (const input of fields) {
      if (input.disabled || !input.name || !input.value.trim()) continue;
      const label = input.labels[0].querySelector("span").textContent;
      const value = input.selectedOptions ? input.selectedOptions[0].text : input.value.trim();
      lines.push(label + " · " + value);
    }
    if (estimate.textContent) lines.push(estimate.textContent);
    const selectedService = form.dataset.service || service;
    const href = await inquiryLink(selectedService, lines.join("\n"), language);
    if (href) {
      trackInquiry(selectedService);
      location.assign(href);
    }
  });
  if (await inquiryLink(service, "", language)) {
    status.textContent = t("Confirm availability and terms in chat.", "空き状況と条件はチャットでご確認ください。");
    button.disabled = false;
  }
}
