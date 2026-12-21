import { loadData } from "./data-loader.js";
import { prepare, card, catalog, fields, options, t, local } from "./service-inquiry.js";

async function init() {
  const data = await loadData("guides");
  const profiles = data.filter(row => row.active && local(row.title) && Array.isArray(row.languages) && row.languages.length);
  const names = new Map([...fields.language.options].map(option => [option.value, option.text]));
  for (const profile of profiles) {
    for (const code of profile.languages) {
      if (!names.has(code)) {
        const label = new Intl.DisplayNames([document.documentElement.lang], { type: "language" }).of(code);
        names.set(code, label);
        fields.language.add(new Option(label, code));
      }
    }
  }
  if (profiles.length) catalog.replaceChildren();
  for (const profile of profiles) {
    card(local(profile.title), profile.languages.map(code => names.get(code)).join(" · "),
      local(profile.description), local(profile.specialties));
  }
  await prepare(() => {
    options(fields.guide, profiles.filter(profile => profile.languages.includes(fields.language.value)));
  });
}

init().catch(console.warn);
