export const SITE = {
  name: "Nube Quindío",
  description:
    "Colchones, bases cama y combos para descansar rico en Armenia, Quindío y municipios cercanos.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  whatsapp: "573000000000",
  phone: "+57 300 000 0000",
  email: "hola@nubequindio.com",
  city: "Armenia, Quindío",
  address: "Armenia, Quindío, Colombia",
  instagram: "https://instagram.com",
  facebook: "https://facebook.com",
  tiktok: "https://tiktok.com",
} as const;

export const STORE_LINKS = [
  { href: "/categoria/colchones", label: "Colchones" },
  { href: "/categoria/bases-cama", label: "Bases cama" },
  { href: "/combos", label: "Combos" },
  { href: "/categoria/almohadas", label: "Almohadas" },
  { href: "/envios", label: "Envíos" },
] as const;
