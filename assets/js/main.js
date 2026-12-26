import { language } from "./language.js";
import { initNavigation } from "./navigation.js";
import { revealOnScroll, afterPaint } from "./utilities.js";

const footer = initNavigation();
revealOnScroll();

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
