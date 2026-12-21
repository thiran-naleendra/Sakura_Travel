import { language } from "./language.js";
import { initNavigation } from "./navigation.js";
import { revealOnScroll, afterPaint } from "./utilities.js";

const footer = initNavigation();
revealOnScroll();

afterPaint(async () => {
  const { initAnalytics, trackInquiry } = await import("./analytics.js");
  document.addEventListener("click", event => {
    const link = event.target.closest('a[data-service][href^="https://wa.me/"]');
    if (link) trackInquiry(link.dataset.service);
  });
  await initAnalytics();
});

afterPaint(async () => {
  const { inquiryButton } = await import("./whatsapp.js");
  const button = await inquiryButton(document.body.dataset.service || "custom-tour", "", language);
  if (button) footer.append(button);
});
