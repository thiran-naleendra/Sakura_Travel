import { loadData } from "./data-loader.js";
import { prepare, fields, options, local } from "./service-inquiry.js";

async function init() {
  const records = await loadData("bikes");
  const { kind, model, start, end } = fields;
  const bikes = records.filter(row => row.active && local(row.title));
  await prepare(() => {
    end.min = start.value || start.min;
    const tuk = kind.value === "tuk-tuk";
    model.disabled = tuk;
    model.closest("label").hidden = tuk;
    model.form.dataset.service = tuk ? "tuk-tuk-rental" : "bike-rental";
    options(model, bikes.filter(row => row.type === kind.value));
  });
}

init().catch(console.warn);
