import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { supabase } = await requireAdminPage();
  const settings = await fetchCompanySettings(supabase);
  return <SettingsForm initialSettings={settings} />;
}
