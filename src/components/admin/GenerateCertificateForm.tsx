"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { CertificateCanvas } from "@/components/certificate/CertificateCanvas";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { RANK_LIST } from "@/lib/constants";
import { buildVerificationUrl, getTodayISODate } from "@/lib/validation";
import type {
  AchievementRank,
  CertificateRecord,
  CompanySettings,
} from "@/lib/types";

export function GenerateCertificateForm({
  settings,
  verifyBaseUrl,
  initialNextNumber = 1010,
}: {
  settings: CompanySettings;
  verifyBaseUrl: string;
  initialNextNumber?: number;
}) {
  const toast = useToast();
  const [nextNumber, setNextNumber] = useState<number>(initialNextNumber);
  const defaultIssueDate =
    settings.default_issue_date_mode === "custom" &&
    settings.custom_default_issue_date
      ? settings.custom_default_issue_date
      : getTodayISODate();

  const [recipientName, setRecipientName] = useState("");
  const [courseTopic, setCourseTopic] = useState("");
  const [achievementRank, setAchievementRank] =
    useState<AchievementRank | "">("");
  const [issueDate, setIssueDate] = useState(defaultIssueDate);
  const [description, setDescription] = useState(settings.default_description);
  const [signatoryName, setSignatoryName] = useState(
    settings.default_signatory_name
  );
  const [signatoryDesignation, setSignatoryDesignation] = useState(
    settings.default_signatory_designation
  );
  const [certificateType, setCertificateType] = useState(
    settings.default_certificate_type
  );

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPreview, setDownloadingPreview] = useState(false);
  const [generated, setGenerated] = useState<CertificateRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const validateAndOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (recipientName.trim().length < 2) {
      setFormError("Please enter the recipient's full name.");
      return;
    }
    if (courseTopic.trim().length < 2) {
      setFormError("Please enter the course, training, or project topic.");
      return;
    }
    if (!achievementRank) {
      setFormError(
        "Please explicitly select an achievement rank (Bronze, Silver, Gold, or Platinum)."
      );
      return;
    }
    if (!issueDate) {
      setFormError("Please choose a valid issue date.");
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmGenerate = async () => {
    if (!achievementRank) return;
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient_name: recipientName.trim(),
          course_topic: courseTopic.trim(),
          achievement_rank: achievementRank,
          issue_date: issueDate,
          description: description.trim(),
          signatory_name: signatoryName.trim(),
          signatory_designation: signatoryDesignation.trim(),
          certificate_type: certificateType.trim(),
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setFormError(payload.error || "Failed to generate certificate.");
        toast.error("Generation failed", payload.error);
        setSubmitting(false);
        setConfirmOpen(false);
        return;
      }

      setGenerated(payload.certificate as CertificateRecord);
      setNextNumber(Number(payload.certificate.certificate_number) + 1);
      setConfirmOpen(false);
      toast.success(
        `Certificate #${payload.certificate.certificate_number} issued`,
        `Assigned ${payload.certificate.achievement_rank} rank to ${payload.certificate.recipient_name}`
      );
    } catch {
      toast.error("Network error while generating certificate");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setRecipientName("");
    setCourseTopic("");
    setAchievementRank("");
    setIssueDate(defaultIssueDate);
    setDescription(settings.default_description);
    setSignatoryName(settings.default_signatory_name);
    setSignatoryDesignation(settings.default_signatory_designation);
    setCertificateType(settings.default_certificate_type);
    setGenerated(null);
    setFormError(null);
    fetch("/api/certificates/next-number", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.nextNumber === "number") setNextNumber(d.nextNumber);
      })
      .catch(() => {});
  };

  const handleCopyVerifyLink = async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(
        buildVerificationUrl(generated.verification_token, verifyBaseUrl)
      );
      setCopied(true);
      toast.success("Verification link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleDownloadPreviewPdf = async () => {
    if (recipientName.trim().length < 2 || courseTopic.trim().length < 2) {
      toast.error(
        "Missing details",
        "Enter recipient name and course/topic first."
      );
      return;
    }
    if (!achievementRank) {
      toast.error(
        "Select a rank",
        "Choose BRONZE, SILVER, GOLD, or PLATINUM before downloading."
      );
      return;
    }
    setDownloadingPreview(true);
    try {
      const res = await fetch("/api/certificates/preview-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient_name: recipientName.trim(),
          course_topic: courseTopic.trim(),
          achievement_rank: achievementRank,
          issue_date: issueDate,
          description: description.trim(),
          signatory_name: signatoryName.trim(),
          signatory_designation: signatoryDesignation.trim(),
          certificate_type: certificateType.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error("Preview PDF failed", err.error || "Check form fields.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Rivexta_PREVIEW_${recipientName.trim().replace(/\s+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(
        "Preview PDF downloaded",
        "Click Confirm & Generate to issue the official certificate with a unique QR token."
      );
    } catch {
      toast.error("Network error while downloading preview PDF");
    } finally {
      setDownloadingPreview(false);
    }
  };

  const previewRank: AchievementRank = generated?.achievement_rank
    ? generated.achievement_rank
    : achievementRank || "GOLD";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
            Generate Certificate
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create an individual official Rivexta certificate with an atomic
            sequential number and unique QR verification token.
          </p>
        </div>
        {generated && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#062957] hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Generate Another
          </button>
        )}
      </div>

      {/* Success Banner after issuance */}
      {generated && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <h2 className="text-base font-extrabold text-emerald-900">
                  Certificate #{generated.certificate_number} Generated
                  Successfully!
                </h2>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Issued to <strong>{generated.recipient_name}</strong> for{" "}
                  <strong>{generated.course_topic}</strong> (
                  {generated.achievement_rank}). Saved permanently in Supabase.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyVerifyLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100/50"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy QR Link"}
              </button>
              <Link
                href={`/verify/${generated.verification_token}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100/50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Verify Page
              </Link>
              <a
                href={`/api/certificates/${generated.id}/pdf`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#062957] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B3466]"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Form column */}
        <form
          onSubmit={validateAndOpenConfirm}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-5"
        >
          <h2 className="text-base font-bold text-[#062957]">
            Recipient & Credential Details
          </h2>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
              Recipient Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              disabled={Boolean(generated)}
              className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none transition focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
              Course / Training / Project Topic{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={courseTopic}
              onChange={(e) => setCourseTopic(e.target.value)}
              placeholder="e.g. Full Stack Web Development"
              disabled={Boolean(generated)}
              className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none transition focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
            />
          </div>

          {/* Explicit manual rank selector */}
          <div>
            <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
              Certificate Achievement Rank{" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {RANK_LIST.map((rank) => {
                const selected = achievementRank === rank.id;
                return (
                  <button
                    key={rank.id}
                    type="button"
                    disabled={Boolean(generated)}
                    onClick={() => setAchievementRank(rank.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition disabled:opacity-60 ${
                      selected
                        ? "border-[#062957] bg-[#062957]/5 ring-2 ring-[#062957]/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: rank.badgeBg,
                        color: rank.accentPrimary,
                        border: `1px solid ${rank.badgeBorder}`,
                      }}
                    >
                      <Award className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#062957]">
                        {rank.shortLabel}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">
                        {rank.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Administrators must manually assign the achievement rank.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                Date of Issue <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                disabled={Boolean(generated)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                Certificate Type
              </label>
              <input
                type="text"
                value={certificateType}
                onChange={(e) => setCertificateType(e.target.value)}
                placeholder="OF ACHIEVEMENT"
                disabled={Boolean(generated)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                Authorized Signatory
              </label>
              <input
                type="text"
                value={signatoryName}
                onChange={(e) => setSignatoryName(e.target.value)}
                disabled={Boolean(generated)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                Designation
              </label>
              <input
                type="text"
                value={signatoryDesignation}
                onChange={(e) => setSignatoryDesignation(e.target.value)}
                disabled={Boolean(generated)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
              Certificate Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={Boolean(generated)}
              className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15 disabled:bg-slate-50"
            />
          </div>

          {!generated && (
            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#062957] text-sm font-bold text-white shadow-sm transition hover:bg-[#0B3466] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#E8CB6D]" />
              )}
              Confirm & Generate Certificate
            </button>
          )}
        </form>

        {/* Live Certificate Preview column */}
        <div className="space-y-3 xl:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-[#062957] uppercase">
              Live A4 Landscape Preview
            </h2>
            <span className="rounded-full bg-slate-200/80 px-3 py-1 text-[11px] font-semibold text-slate-600">
              {generated
                ? `Official #${generated.certificate_number}`
                : `Next Series No. #${nextNumber}`}
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
            <CertificateCanvas
              data={{
                certificateNumber: generated?.certificate_number ?? nextNumber,
                verificationToken: generated?.verification_token,
                recipientName: recipientName || "Recipient Name",
                courseTopic: courseTopic || "Course / Training / Project Topic",
                achievementRank: previewRank,
                issueDate,
                description,
                signatoryName,
                signatoryDesignation,
                certificateType,
                companyName: settings.company_name,
                websiteUrl: settings.website_url,
                logoUrl: settings.logo_url,
                showRankBadge: settings.show_rank_badge,
                showWatermark: settings.show_watermark,
                verifyBaseUrl,
              }}
            />
          </div>

          {/* Download PDF Action Bar directly beneath preview */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-slate-500">
              {generated
                ? `Official Certificate #${generated.certificate_number} with live QR verification token.`
                : "Download a draft PDF to check layout before issuing officially."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {generated ? (
                <>
                  <button
                    type="button"
                    onClick={handleCopyVerifyLink}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#062957] hover:bg-slate-50"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "Copied" : "Copy Link"}
                  </button>
                  <Link
                    href={`/verify/${generated.verification_token}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#062957] hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Verify
                  </Link>
                  <a
                    href={`/api/certificates/${generated.id}/pdf`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#062957] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0B3466]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#E8CB6D]" />
                    Download PDF
                  </a>
                </>
              ) : (
                <button
                  type="button"
                  disabled={downloadingPreview}
                  onClick={handleDownloadPreviewPdf}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E78E0] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1B65C0] disabled:opacity-60"
                >
                  {downloadingPreview ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  {downloadingPreview ? "Preparing PDF..." : "Download PDF"}
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            Downloaded PDF uses native vector curves, embedded static fonts
            (Cinzel, Playfair Display, Montserrat), and high-ECC QR encoding.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Certificate Issuance"
        description={`Issue a permanent official certificate to "${recipientName}" for "${courseTopic}" with ${achievementRank} achievement rank? The next sequential number (series starting from 1010) will be atomically assigned.`}
        confirmLabel="Issue Certificate"
        loading={submitting}
        onConfirm={handleConfirmGenerate}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
