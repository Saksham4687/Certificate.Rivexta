import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { RANK_LIST } from "@/lib/constants";
import { getTodayISODate, getVerifyBaseUrl } from "@/lib/validation";
import { CertificateCanvas } from "@/components/certificate/CertificateCanvas";

export const dynamic = "force-dynamic";

export default async function AchievementRanksPage() {
  const { supabase } = await requireAdminPage();
  const [{ data: statsData }, settings] = await Promise.all([
    supabase.rpc("get_dashboard_stats"),
    fetchCompanySettings(supabase),
  ]);

  const row = Array.isArray(statsData) ? statsData[0] : statsData;
  const counts: Record<string, number> = {
    BRONZE: Number(row?.bronze_count ?? 0),
    SILVER: Number(row?.silver_count ?? 0),
    GOLD: Number(row?.gold_count ?? 0),
    PLATINUM: Number(row?.platinum_count ?? 0),
  };

  const today = getTodayISODate();
  const verifyBaseUrl = getVerifyBaseUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
          Achievement Ranks
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          All four tiers preserve the official Rivexta Technologies LLP layout
          while customizing the rosette medal, achievement badge, and accent
          trim. Ranks are always assigned manually by an administrator.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {RANK_LIST.map((rank) => (
          <div
            key={rank.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <span
                  className="h-3.5 w-3.5 rounded-full ring-4 ring-slate-100"
                  style={{ backgroundColor: rank.accentPrimary }}
                />
                <div>
                  <h2 className="text-sm font-extrabold text-[#062957]">
                    {rank.label}
                  </h2>
                  <p className="text-[11px] font-medium text-slate-500">
                    {rank.tagline}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#062957]">
                  {counts[rank.id].toLocaleString("en-IN")} issued
                </span>
                <Link
                  href={`/admin/certificates?rank=${rank.id}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1E78E0] hover:underline"
                >
                  Filter
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="bg-slate-50 p-4">
              <CertificateCanvas
                data={{
                  certificateNumber: 1010,
                  recipientName: "Recipient Name",
                  courseTopic: "Course / Training / Project Topic",
                  achievementRank: rank.id,
                  issueDate: today,
                  description: settings.default_description,
                  signatoryName: settings.default_signatory_name,
                  signatoryDesignation: settings.default_signatory_designation,
                  certificateType: settings.default_certificate_type,
                  companyName: settings.company_name,
                  websiteUrl: settings.website_url,
                  logoUrl: settings.logo_url,
                  showRankBadge: settings.show_rank_badge,
                  showWatermark: settings.show_watermark,
                  verifyBaseUrl,
                }}
              />
            </div>

            <div className="px-5 py-3.5 text-xs leading-relaxed text-slate-600">
              {rank.description}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
