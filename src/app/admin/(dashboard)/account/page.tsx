import { requireAdminPage } from "@/lib/auth";
import { AccountSecurityForm } from "@/components/admin/AccountSecurityForm";

export const dynamic = "force-dynamic";

export default async function AccountSecurityPage() {
  const { admin } = await requireAdminPage();
  return <AccountSecurityForm admin={admin} />;
}
