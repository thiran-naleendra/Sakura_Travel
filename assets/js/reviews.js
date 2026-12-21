import { loadData } from "./data-loader.js";
import { language } from "./language.js";

loadData("reviews").then(records => {
  const approved = records.filter(row => row.active === true && row.verified === true
    && typeof row.text?.[language] === "string" && row.text[language].trim());
  if (!approved.length) return;
  const quotes = approved.map(row => {
    const block = document.createElement("blockquote");
    block.className = "card";
    block.textContent = row.text[language];
    return block;
  });
  document.getElementById("reviews").replaceChildren(...quotes);
}).catch(console.warn);
