import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { BulkGenerator } from "@/components/admin/BulkGenerator";

export const dynamic = "force-dynamic";

export default async function BulkGeneratePage() {
  const { supabase } = await requireAdminPage();
  const settings = await fetchCompanySettings(supabase);
  return <BulkGenerator settings={settings} />;
}
