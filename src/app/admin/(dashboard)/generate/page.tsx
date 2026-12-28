import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { getVerifyBaseUrl } from "@/lib/validation";
import { GenerateCertificateForm } from "@/components/admin/GenerateCertificateForm";

export const dynamic = "force-dynamic";

export default async function GenerateCertificatePage() {
  const { supabase } = await requireAdminPage();
  const [settings, { data: nextNumData }] = await Promise.all([
    fetchCompanySettings(supabase),
    supabase.rpc("get_next_certificate_number"),
  ]);

  return (
    <GenerateCertificateForm
      settings={settings}
      verifyBaseUrl={getVerifyBaseUrl()}
      initialNextNumber={Number(nextNumData ?? 1010)}
    />
  );
}
