import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Administración",
    template: "%s · Admin Nube Quindío",
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
