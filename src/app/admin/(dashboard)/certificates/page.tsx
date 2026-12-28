import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { getVerifyBaseUrl } from "@/lib/validation";
import { CertificatesTable } from "@/components/admin/CertificatesTable";

export const dynamic = "force-dynamic";

export default async function AllCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ rank?: string; status?: string }>;
}) {
  const { supabase } = await requireAdminPage();
  const [settings, params] = await Promise.all([
    fetchCompanySettings(supabase),
    searchParams,
  ]);

  return (
    <CertificatesTable
      settings={settings}
      verifyBaseUrl={getVerifyBaseUrl()}
      defaultRank={params.rank?.toUpperCase() || ""}
      defaultStatus={params.status?.toUpperCase() || ""}
    />
  );
}
