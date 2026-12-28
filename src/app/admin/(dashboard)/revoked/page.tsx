import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { getVerifyBaseUrl } from "@/lib/validation";
import { CertificatesTable } from "@/components/admin/CertificatesTable";

export const dynamic = "force-dynamic";

export default async function RevokedCertificatesPage() {
  const { supabase } = await requireAdminPage();
  const settings = await fetchCompanySettings(supabase);

  return (
    <CertificatesTable
      settings={settings}
      verifyBaseUrl={getVerifyBaseUrl()}
      lockRevokedOnly
      title="Revoked Certificates"
      subtitle="All revoked credentials. Their certificate numbers stay permanently reserved and public QR scans immediately display REVOKED status."
    />
  );
}
