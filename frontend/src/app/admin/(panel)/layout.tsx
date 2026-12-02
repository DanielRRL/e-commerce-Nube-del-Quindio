import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-server";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();

  return <AdminShell user={user}>{children}</AdminShell>;
}
