import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Award,
  Calendar,
  BookOpen,
  User,
  Building2,
  Hash,
  UserCheck,
  ArrowLeft,
  Mail,
  Globe,
} from "lucide-react";
import { ACHIEVEMENT_RANKS, DEFAULT_COMPANY } from "@/lib/constants";
import { formatDisplayDate } from "@/lib/validation";
import type { PublicVerificationResult } from "@/lib/types";

export function VerificationResultCard({
  status,
  certificate,
  queriedValue,
}: {
  status: "VALID" | "REVOKED" | "INVALID";
  certificate?: PublicVerificationResult | null;
  queriedValue?: string;
}) {
  const companyName = certificate?.company_name || DEFAULT_COMPANY.name;
  const websiteUrl = certificate?.website_url || DEFAULT_COMPANY.website;
  const contactEmail = certificate?.contact_email || DEFAULT_COMPANY.email;
  const logoSrc = certificate?.logo_url || "/branding/rivexta-logo.png";

  const bannerConfig =
    status === "VALID"
      ? {
          bg: "bg-emerald-50 border-emerald-200",
          iconBg: "bg-emerald-600 text-white",
          Icon: ShieldCheck,
          title: "VERIFIED – AUTHENTIC CERTIFICATE",
          titleColor: "text-emerald-800",
          desc: `This certificate has been successfully verified in the official records of ${companyName}.`,
        }
      : status === "REVOKED"
        ? {
            bg: "bg-rose-50 border-rose-200",
            iconBg: "bg-rose-600 text-white",
            Icon: ShieldAlert,
            title: "REVOKED CERTIFICATE",
            titleColor: "text-rose-800",
            desc: "This certificate has been revoked by the issuing organization and is no longer valid.",
          }
        : {
            bg: "bg-amber-50 border-amber-200",
            iconBg: "bg-amber-600 text-white",
            Icon: ShieldX,
            title: "INVALID CERTIFICATE",
            titleColor: "text-amber-900",
            desc: "No matching certificate was found in our official records.",
          };

  const StatusIcon = bannerConfig.Icon;
  const rankTheme = certificate
    ? ACHIEVEMENT_RANKS[certificate.achievement_rank]
    : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-[#062957]/6">
      {/* Top Organization Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-[#062957] px-6 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt={companyName}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">{companyName}</div>
            <div className="text-[11px] text-sky-200">
              Official Credential Verification Record
            </div>
          </div>
        </div>
        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase">
          Live Database Check
        </span>
      </div>

      {/* Status Banner */}
      <div className={`border-b px-6 py-6 ${bannerConfig.bg}`}>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm ${bannerConfig.iconBg}`}
          >
            <StatusIcon className="h-7 w-7" />
          </div>
          <div>
            <h2
              className={`text-lg font-extrabold tracking-tight sm:text-xl ${bannerConfig.titleColor}`}
            >
              {bannerConfig.title}
            </h2>
            <p className="mt-1 text-sm text-slate-700">{bannerConfig.desc}</p>
            {status === "INVALID" && queriedValue && (
              <p className="mt-1.5 text-xs font-medium text-slate-500">
                Searched reference: <code className="rounded bg-white/80 px-1.5 py-0.5 text-slate-800">{queriedValue}</code>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Certificate Details */}
      {certificate && (
        <div className="p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailRow
              icon={<Hash className="h-4 w-4 text-[#1E78E0]" />}
              label="Certificate Number"
              value={`#${certificate.certificate_number}`}
              highlight
            />
            <DetailRow
              icon={<User className="h-4 w-4 text-[#1E78E0]" />}
              label="Recipient Name"
              value={certificate.recipient_name}
              highlight
            />
            <DetailRow
              icon={<BookOpen className="h-4 w-4 text-[#1E78E0]" />}
              label="Course / Training / Project Topic"
              value={certificate.course_topic}
              className="sm:col-span-2"
            />
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <Award className="h-4 w-4 text-[#1E78E0]" />
                Achievement Rank
              </div>
              {rankTheme && (
                <div className="mt-2 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold tracking-wider uppercase"
                  style={{
                    backgroundColor: rankTheme.badgeBg,
                    borderColor: rankTheme.badgeBorder,
                    color: rankTheme.badgeText,
                  }}
                >
                  <span style={{ color: rankTheme.accentPrimary }}>★</span>
                  {rankTheme.label}
                </div>
              )}
            </div>
            <DetailRow
              icon={<Calendar className="h-4 w-4 text-[#1E78E0]" />}
              label="Date of Issue"
              value={formatDisplayDate(certificate.issue_date)}
            />
            <DetailRow
              icon={<Building2 className="h-4 w-4 text-[#1E78E0]" />}
              label="Issuing Organization"
              value={companyName}
            />
            <DetailRow
              icon={<UserCheck className="h-4 w-4 text-[#1E78E0]" />}
              label="Authorized Signatory"
              value={`${certificate.signatory_name} (${certificate.signatory_designation})`}
            />
          </div>

          {status === "REVOKED" && certificate.revoked_at && (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              Revoked on:{" "}
              <strong>
                {new Date(certificate.revoked_at).toLocaleString("en-IN", {
                  dateStyle: "long",
                  timeStyle: "short",
                  timeZone: "Asia/Kolkata",
                })}{" "}
                IST
              </strong>
            </div>
          )}
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 text-xs text-slate-500">
        <Link
          href="/verify"
          className="inline-flex items-center gap-1.5 font-semibold text-[#062957] hover:text-[#1E78E0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Verify another certificate
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1E78E0]"
          >
            <Globe className="h-3.5 w-3.5" />
            {websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
          <a
            href={`mailto:${contactEmail}`}
            className="inline-flex items-center gap-1 hover:text-[#1E78E0]"
          >
            <Mail className="h-3.5 w-3.5" />
            {contactEmail}
          </a>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
  highlight = false,
  className = "",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-slate-100 bg-slate-50/70 p-4 ${className}`}>
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
        {icon}
        {label}
      </div>
      <div
        className={`mt-1.5 break-words ${
          highlight ? "text-base font-bold text-[#062957]" : "text-sm font-semibold text-slate-800"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
