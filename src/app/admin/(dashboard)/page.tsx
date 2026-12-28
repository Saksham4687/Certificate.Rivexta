import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { getVerifyBaseUrl } from "@/lib/validation";
import { DashboardView } from "@/components/admin/DashboardView";
import type { CertificateRecord, DashboardStats } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { supabase } = await requireAdminPage();

  const [{ data: statsData }, { data: recentData }, settings] =
    await Promise.all([
      supabase.rpc("get_dashboard_stats"),
      supabase
        .from("certificates")
        .select("*")
        .order("certificate_number", { ascending: false })
        .limit(10),
      fetchCompanySettings(supabase),
    ]);

  const row = Array.isArray(statsData) ? statsData[0] : statsData;
  const stats: DashboardStats = {
    total_certificates: Number(row?.total_certificates ?? 0),
    valid_certificates: Number(row?.valid_certificates ?? 0),
    revoked_certificates: Number(row?.revoked_certificates ?? 0),
    generated_today: Number(row?.generated_today ?? 0),
    bronze_count: Number(row?.bronze_count ?? 0),
    silver_count: Number(row?.silver_count ?? 0),
    gold_count: Number(row?.gold_count ?? 0),
    platinum_count: Number(row?.platinum_count ?? 0),
  };

  return (
    <DashboardView
      stats={stats}
      recentCertificates={(recentData ?? []) as CertificateRecord[]}
      settings={settings}
      verifyBaseUrl={getVerifyBaseUrl()}
    />
  );
}
