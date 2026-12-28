"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileText,
  CheckCircle2,
  Ban,
  CalendarClock,
  Award,
  FilePlus2,
  Files,
  Eye,
  Download,
  ArrowRight,
} from "lucide-react";
import { RankBadge, StatusBadge } from "@/components/ui/RankBadge";
import { CertificatePreviewModal } from "@/components/certificate/CertificatePreviewModal";
import { formatDisplayDate } from "@/lib/validation";
import type {
  CertificateRecord,
  CompanySettings,
  DashboardStats,
} from "@/lib/types";

export function DashboardView({
  stats,
  recentCertificates,
  settings,
  verifyBaseUrl,
}: {
  stats: DashboardStats;
  recentCertificates: CertificateRecord[];
  settings: CompanySettings;
  verifyBaseUrl: string;
}) {
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);

  const primaryCards = [
    {
      label: "Total Certificates",
      value: stats.total_certificates,
      icon: FileText,
      accent: "bg-[#062957] text-white",
      sub: "All-time issued",
    },
    {
      label: "Valid Certificates",
      value: stats.valid_certificates,
      icon: CheckCircle2,
      accent: "bg-emerald-600 text-white",
      sub: "Active & verifiable",
    },
    {
      label: "Revoked Certificates",
      value: stats.revoked_certificates,
      icon: Ban,
      accent: "bg-rose-600 text-white",
      sub: "Numbers reserved",
    },
    {
      label: "Generated Today",
      value: stats.generated_today,
      icon: CalendarClock,
      accent: "bg-[#1E78E0] text-white",
      sub: "IST calendar day",
    },
  ];

  const rankCards = [
    {
      label: "Bronze Certificates",
      value: stats.bronze_count,
      color: "#B87333",
      bg: "bg-amber-50 border-amber-700/20",
      href: "/admin/certificates?rank=BRONZE",
    },
    {
      label: "Silver Certificates",
      value: stats.silver_count,
      color: "#7C8B99",
      bg: "bg-slate-50 border-slate-300/70",
      href: "/admin/certificates?rank=SILVER",
    },
    {
      label: "Gold Certificates",
      value: stats.gold_count,
      color: "#C9A23A",
      bg: "bg-yellow-50 border-yellow-600/25",
      href: "/admin/certificates?rank=GOLD",
    },
    {
      label: "Platinum Certificates",
      value: stats.platinum_count,
      color: "#526982",
      bg: "bg-sky-50 border-slate-400/30",
      href: "/admin/certificates?rank=PLATINUM",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time statistics for Rivexta Technologies LLP issued
            credentials.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/bulk"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#062957] shadow-sm transition hover:bg-slate-50"
          >
            <Files className="h-4 w-4 text-[#1E78E0]" />
            Bulk Generate
          </Link>
          <Link
            href="/admin/generate"
            className="inline-flex items-center gap-2 rounded-xl bg-[#062957] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0B3466]"
          >
            <FilePlus2 className="h-4 w-4 text-[#E8CB6D]" />
            Generate Certificate
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {primaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#062957]">
                    {card.value.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-slate-400">
                    {card.sub}
                  </p>
                </div>
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-sm ${card.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rank Distribution Cards */}
      <div>
        <h2 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
          Certificates by Achievement Rank
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {rankCards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={`group flex items-center justify-between rounded-2xl border p-4 transition hover:shadow-sm ${card.bg}`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm"
                  style={{ color: card.color }}
                >
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-600">{card.label}</p>
                  <p className="text-2xl font-extrabold text-[#062957]">
                    {card.value.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#062957]" />
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Certificates Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#062957]">
              Recent Certificates Generated
            </h2>
            <p className="text-xs text-slate-500">
              Latest 10 records issued in the system
            </p>
          </div>
          <Link
            href="/admin/certificates"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1E78E0] hover:underline"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Cert No.</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Course / Topic</th>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Issue Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentCertificates.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No certificates generated yet.{" "}
                    <Link
                      href="/admin/generate"
                      className="font-bold text-[#1E78E0] hover:underline"
                    >
                      Generate your first certificate →
                    </Link>
                  </td>
                </tr>
              ) : (
                recentCertificates.map((cert) => (
                  <tr
                    key={cert.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 font-bold text-[#062957]">
                      #{cert.certificate_number}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {cert.recipient_name}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-600">
                      {cert.course_topic}
                    </td>
                    <td className="px-4 py-3.5">
                      <RankBadge rank={cert.achievement_rank} />
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                      {formatDisplayDate(cert.issue_date)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={cert.certificate_status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewCert(cert)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#062957]"
                          title="Preview Certificate"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <a
                          href={`/api/certificates/${cert.id}/pdf`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#1E78E0]"
                          title="Download PDF"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CertificatePreviewModal
        certificate={previewCert}
        settings={settings}
        verifyBaseUrl={verifyBaseUrl}
        onClose={() => setPreviewCert(null)}
      />
    </div>
  );
}
