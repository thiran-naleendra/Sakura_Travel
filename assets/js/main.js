import { language } from "./language.js";
import { loadData } from "./data-loader.js";
import { initNavigation } from "./navigation.js";
import { revealOnScroll, afterPaint } from "./utilities.js";

const footer = initNavigation();
revealOnScroll();

afterPaint(async () => {
  const { socialLinks, whatsappJapanese } = await loadData("settings");
  if (/^81\d{10}$/.test(whatsappJapanese)) {
    const support = document.createElement("div");
    support.className = "japanese-support";
    support.lang = "ja";
    const link = document.createElement("a");
    link.href = "https://wa.me/" + whatsappJapanese + "?text=" +
      encodeURIComponent("こんにちは。スリランカ旅行について日本語で相談したいです。");
    link.dataset.service = "japanese-support";
    link.textContent = "WhatsApp: " + whatsappJapanese.replace(/^(81)(\d{2})(\d{4})(\d{4})$/, "+$1 $2-$3-$4");
    support.append("日本語でのお問い合わせ・ご予約", link);
    footer.querySelector(".number").after(support);
    const direct = document.querySelector("#japanese-contact");
    if (direct) direct.replaceWith(link.cloneNode(true));
  }
  if (!socialLinks) return;
  const social = document.createElement("div");
  social.className = "footer-social";
  social.setAttribute("role", "group");
  social.setAttribute("aria-label", language === "ja" ? "公式SNS" : "Social media");
  for (const [name, url] of Object.entries(socialLinks)) {
    if (!url.startsWith("https://")) continue;
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = name;
    link.setAttribute("aria-label", name + (language === "ja" ? "（新しいタブで開く）" : " (opens in a new tab)"));
    social.append(link);
  }
  footer.querySelector(".number").after(social);
});

const credits = document.createElement("small");
credits.className = "site-credit";
const copyright = document.createElement("span");
const designer = document.createElement("span");
const phone = document.createElement("a");
phone.href = "tel:+94705651857";
phone.textContent = "0705651857";
designer.append(language === "ja" ? "ウェブサイト制作： " : "Website by ", "WebX Tech Solutions · ", phone);
credits.append(copyright, designer);
footer.append(credits);

const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Colombo" });
function updateCopyright() {
  copyright.textContent = "© " + year.format(new Date()) + " Sakura Travel";
}
updateCopyright();
setInterval(updateCopyright, 60000);
document.addEventListener("visibilitychange", updateCopyright);

afterPaint(async () => {
  const { initAnalytics, trackInquiry } = await import("./analytics.js");
  document.addEventListener("click", event => {
    const link = event.target.closest('a[data-service][href^="https://wa.me/"]');
    if (link) trackInquiry(link.dataset.service);
  });
  await initAnalytics();
});

afterPaint(async () => {
  const { inquiryLink } = await import("./whatsapp.js");
  const service = document.body.dataset.service || "custom-tour";
  const url = await inquiryLink(service, "", language);
  if (!url) return;
  const link = footer.querySelector(".number");
  link.href = url;
  link.dataset.service = service;
  const number = new URL(url).pathname.slice(1).replace(/^(94)(\d{2})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
  link.textContent = "WhatsApp · " + number;
});
