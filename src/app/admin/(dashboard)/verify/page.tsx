import { requireAdminPage } from "@/lib/auth";
import { AdminVerifyTool } from "@/components/admin/AdminVerifyTool";

export const dynamic = "force-dynamic";

export default async function AdminVerifyPage() {
  await requireAdminPage();
  return <AdminVerifyTool />;
}
