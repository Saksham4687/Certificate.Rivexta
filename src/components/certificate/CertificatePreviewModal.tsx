"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Copy, Check, X, Ban } from "lucide-react";
import { CertificateCanvas } from "./CertificateCanvas";
import { RankBadge, StatusBadge } from "@/components/ui/RankBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { buildVerificationUrl } from "@/lib/validation";
import type { CertificateRecord, CompanySettings } from "@/lib/types";

export function CertificatePreviewModal({
  certificate,
  settings,
  verifyBaseUrl,
  onClose,
}: {
  certificate: CertificateRecord | null;
  settings: Pick<
    CompanySettings,
    "company_name" | "website_url" | "logo_url" | "show_rank_badge" | "show_watermark"
  >;
  verifyBaseUrl: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!certificate) return null;

  const verifyUrl = buildVerificationUrl(
    certificate.verification_token,
    verifyBaseUrl
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      toast.success("Verification link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#062957]/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-base font-bold text-[#062957]">
              Certificate #{certificate.certificate_number}
            </h3>
            <RankBadge rank={certificate.achievement_rank} />
            <StatusBadge status={certificate.certificate_status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Canvas */}
        <div className="overflow-y-auto bg-slate-100 p-4 sm:p-6">
          {certificate.certificate_status === "REVOKED" && (
            <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              <Ban className="h-4 w-4 shrink-0" />
              <span>
                This certificate has been <strong>REVOKED</strong>
                {certificate.revocation_reason
                  ? ` — Reason: ${certificate.revocation_reason}`
                  : "."}
                {" "}Public QR verification immediately shows revoked status.
              </span>
            </div>
          )}

          <CertificateCanvas
            data={{
              certificateNumber: certificate.certificate_number,
              verificationToken: certificate.verification_token,
              recipientName: certificate.recipient_name,
              courseTopic: certificate.course_topic,
              achievementRank: certificate.achievement_rank,
              issueDate: certificate.issue_date,
              description: certificate.description,
              signatoryName: certificate.signatory_name,
              signatoryDesignation: certificate.signatory_designation,
              certificateType: certificate.certificate_type,
              companyName: settings.company_name,
              websiteUrl: settings.website_url,
              logoUrl: settings.logo_url,
              showRankBadge: settings.show_rank_badge,
              showWatermark: settings.show_watermark,
              verifyBaseUrl,
            }}
          />
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-slate-500">
              {verifyUrl}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy Link"}
            </button>
            <Link
              href={`/verify/${certificate.verification_token}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#062957] hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Public Verify
            </Link>
            <a
              href={`/api/certificates/${certificate.id}/pdf`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#062957] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3466]"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
