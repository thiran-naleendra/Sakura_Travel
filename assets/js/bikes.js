import { loadData } from "./data-loader.js";
import { prepare, card, catalog, fields, options, t, local, money } from "./service-inquiry.js";

async function init() {
  const records = await loadData("bikes");
  const { kind, model, start, end } = fields;
  const bikes = records.filter(row => row.active && local(row.title));
  const unknown = t("On request","要問い合わせ");
  catalog.replaceChildren();
  for (const category of kind.options) {
    const models = bikes.filter(row => row.type === category.value);
    for (const bike of models.length ? models : [{}]) {
      const specs = [bike.engineCc > 0 && bike.engineCc + " cc", local(bike.transmission),
        bike.capacity > 0 && bike.capacity + t(" seats","人乗り"), local(bike.specifications)].filter(Boolean);
      card([category.text, local(bike.title)].filter(Boolean).join(" · "),
        local(bike.description),
        t("Specifications · ","仕様 · ") + (specs.join(" · ") || unknown),
        t("Daily · ","日額 · ") + (money(bike.dailyRate, bike.currency) || unknown),
        t("Weekly · ","週額 · ") + (money(bike.weeklyRate, bike.currency) || unknown),
        local(bike.conditions));
    }
  }
  await prepare(() => {
    end.min = start.value || start.min;
    options(model, bikes.filter(row => row.type === kind.value));
  });
}

init().catch(console.warn);
