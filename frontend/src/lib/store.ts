import type { StoreSettings } from "@/types/api";
import { SITE } from "./site";

export const FALLBACK_STORE: StoreSettings = {
  business_name: SITE.name,
  whatsapp_number: SITE.whatsapp,
  phone: SITE.phone,
  email: SITE.email,
  address: SITE.address,
  city: "Armenia",
  department: "Quindío",
  opening_hours: "Lun–Sáb · 9:00 a.m. – 6:00 p.m.",
  instagram_url: SITE.instagram,
  facebook_url: SITE.facebook,
  tiktok_url: SITE.tiktok,
  announcement:
    "Envío local en Armenia y municipios cercanos · Asesoría por WhatsApp",
  hero_title: "Un descanso bien cafetero.",
  hero_subtitle:
    "Colchones, bases cama y combos para dormir rico, como en casa. Atención cercana y entrega local en Armenia y municipios cercanos.",
  hero_cta_label: "Ver colchones",
  hero_cta_url: "/categoria/colchones",
  accept_orders: true,
  cash_on_delivery_enabled: false,
  transfer_enabled: true,
};
