import { loadData } from "./data-loader.js";

export async function initAnalytics() {
  const [seo, settings] = await Promise.all([loadData("seo"), loadData("settings")]);
  const id = settings.ga4;
  if (!seo.analyticsEnabled || !/^G-[A-Z0-9]+$/.test(id) || id === "G-XXXXXXXXXX") return;
  if (window.gtag) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", id, {
    page_location: location.origin + location.pathname,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.append(script);
}

// Never send the wa.me URL, phone number, dates or free-text inquiry fields.
export function trackInquiry(service) {
  window.gtag?.("event", "whatsapp_click", {
    service,
    page_language: document.documentElement.lang,
    transport_type: "beacon"
  });
}
