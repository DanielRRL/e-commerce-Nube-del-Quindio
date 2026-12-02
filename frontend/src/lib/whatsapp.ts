import { SITE } from "./site";

export function whatsappLink(message: string, number = SITE.whatsapp) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
