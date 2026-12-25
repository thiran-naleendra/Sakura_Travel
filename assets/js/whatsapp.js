import { loadData } from "./data-loader.js";

// Supply a package or service title as detail when available.
export async function inquiryLink(serviceId, detail = "", lang = "en", customMessage = "") {
  const [settings, services] = await Promise.all([loadData("settings"), loadData("services")]);
  const service = services.find(item => item.id === serviceId);
  const phone = settings.whatsapp;
  if (!service?.active || typeof phone !== "string" || !/^[1-9]\d{6,14}$/.test(phone)) return null;
  const title = service.title[lang] || service.title.en;
  const message = lang === "ja"
    ? [`こんにちは。サクラトラベルの「${title}」についてお伺いします。`, detail,
       "料金と空き状況を教えていただけますか。よろしくお願いいたします。"].filter(Boolean).join("\n\n")
    : "Please send details about " + [title, detail].filter(Boolean).join(" — ") + ".";
  // Generic site-wide chat uses custom-tour too. Only add the policy to package inquiries.
  const packageInquiry = service.excluded?.en.includes("Accommodation") &&
    (serviceId !== "custom-tour" || detail || location.pathname.endsWith("/custom-tour.html"));
  const stay = lang === "ja"
    ? "宿泊先は自分で選び、予約・支払いをします。宿泊先に合わせて移動や送迎の調整をお願いします。"
    : "I’ll choose, book and pay for my own accommodation. Please coordinate transportation, pickup and drop-off with my chosen accommodation.";
  const body = [customMessage || message, packageInquiry && stay].filter(Boolean).join("\n\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(body)}`;
}

export async function inquiryButton(serviceId, detail = "", lang = "en") {
  const href = await inquiryLink(serviceId, detail, lang);
  if (!href) return null;
  const labels = await loadData("languages/" + lang);
  const link = document.createElement("a");
  link.className = "button button--whatsapp";
  link.dataset.service = serviceId;
  link.href = href;
  link.textContent = labels.inquiry;
  return link;
}
