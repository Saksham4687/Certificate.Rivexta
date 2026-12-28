"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Eye,
  Download,
  Copy,
  ExternalLink,
  Ban,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { RankBadge, StatusBadge } from "@/components/ui/RankBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CertificatePreviewModal } from "@/components/certificate/CertificatePreviewModal";
import { useToast } from "@/components/ui/ToastProvider";
import { buildVerificationUrl, formatDisplayDate } from "@/lib/validation";
import type { CertificateRecord, CompanySettings } from "@/lib/types";

export function CertificatesTable({
  settings,
  verifyBaseUrl,
  defaultStatus = "",
  defaultRank = "",
  title = "All Certificates",
  subtitle = "Search, filter, preview, download, and manage issued Rivexta certificates.",
  lockRevokedOnly = false,
}: {
  settings: CompanySettings;
  verifyBaseUrl: string;
  defaultStatus?: string;
  defaultRank?: string;
  title?: string;
  subtitle?: string;
  lockRevokedOnly?: boolean;
}) {
  const toast = useToast();
  const [rows, setRows] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [rank, setRank] = useState(defaultRank);
  const [status, setStatus] = useState(lockRevokedOnly ? "REVOKED" : defaultStatus);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 15,
    total: 0,
    totalPages: 1,
  });

  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<CertificateRecord | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [revoking, setRevoking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "15",
      });
      if (search.trim()) qs.set("search", search.trim());
      if (rank) qs.set("rank", rank);
      if (lockRevokedOnly) {
        qs.set("status", "REVOKED");
      } else if (status) {
        qs.set("status", status);
      }
      if (dateFrom) qs.set("dateFrom", dateFrom);
      if (dateTo) qs.set("dateTo", dateTo);

      const res = await fetch(`/api/certificates?${qs.toString()}`, {
        cache: "no-store",
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error("Failed to load certificates", payload.error);
        return;
      }
      setRows(payload.data ?? []);
      setPagination(payload.pagination);
    } catch {
      toast.error("Network error while loading certificates");
    } finally {
      setLoading(false);
    }
  }, [page, search, rank, status, dateFrom, dateTo, lockRevokedOnly, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  const handleResetFilters = () => {
    setSearch("");
    setRank("");
    if (!lockRevokedOnly) setStatus("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleCopy = async (cert: CertificateRecord) => {
    try {
      await navigator.clipboard.writeText(
        buildVerificationUrl(cert.verification_token, verifyBaseUrl)
      );
      toast.success(`Copied verification link for #${cert.certificate_number}`);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      const res = await fetch(`/api/certificates/${revokeTarget.id}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: revokeReason.trim() }),
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error("Revocation failed", payload.error);
        return;
      }
      toast.success(
        `Certificate #${revokeTarget.certificate_number} revoked`,
        "Public QR verification immediately reflects revoked status."
      );
      setRevokeTarget(null);
      setRevokeReason("");
      load();
    } catch {
      toast.error("Network error while revoking");
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#062957] shadow-sm">
          {pagination.total.toLocaleString("en-IN")} Record
          {pagination.total === 1 ? "" : "s"}
        </span>
      </div>

      {/* Filters Toolbar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search cert no., recipient, or topic..."
            className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#1E78E0]"
          />
        </div>

        <select
          value={rank}
          onChange={(e) => {
            setRank(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold outline-none focus:border-[#1E78E0]"
        >
          <option value="">All Ranks</option>
          <option value="BRONZE">Bronze</option>
          <option value="SILVER">Silver</option>
          <option value="GOLD">Gold</option>
          <option value="PLATINUM">Platinum</option>
        </select>

        {!lockRevokedOnly && (
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold outline-none focus:border-[#1E78E0]"
          >
            <option value="">All Statuses</option>
            <option value="VALID">Valid</option>
            <option value="REVOKED">Revoked</option>
          </select>
        )}

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          title="Issue date from"
          className="h-10 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#1E78E0]"
        />

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            title="Issue date to"
            className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#1E78E0]"
          />
          <button
            type="button"
            onClick={handleResetFilters}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-[#062957]"
            title="Reset filters"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Cert No.</th>
                <th className="px-4 py-3.5">Recipient Name</th>
                <th className="px-4 py-3.5">Course / Topic</th>
                <th className="px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Issue Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Created</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#1E78E0]" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-14 text-center text-sm text-slate-500"
                  >
                    No certificates match your current search or filter criteria.
                  </td>
                </tr>
              ) : (
                rows.map((cert) => (
                  <tr
                    key={cert.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 font-extrabold text-[#062957]">
                      #{cert.certificate_number}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {cert.recipient_name}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3.5 text-xs text-slate-600">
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
                    <td className="px-4 py-3.5 text-[11px] text-slate-500">
                      {new Date(cert.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewCert(cert)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#062957]"
                          title="Preview Certificate"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={`/api/certificates/${cert.id}/pdf`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#1E78E0]"
                          title="Download PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(cert)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#062957]"
                          title="Copy Verification Link"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          href={`/verify/${cert.verification_token}`}
                          target="_blank"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-emerald-700"
                          title="Verify Certificate"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        {cert.certificate_status === "VALID" && (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(cert)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Revoke Certificate"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{pagination.page}</strong> of{" "}
            <strong>{pagination.totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <CertificatePreviewModal
        certificate={previewCert}
        settings={settings}
        verifyBaseUrl={verifyBaseUrl}
        onClose={() => setPreviewCert(null)}
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        variant="danger"
        title={`Revoke Certificate #${revokeTarget?.certificate_number}?`}
        description={`This immediately marks "${revokeTarget?.recipient_name}"'s certificate as REVOKED in public QR verification. Certificate #${revokeTarget?.certificate_number} will remain permanently reserved and will never be reused.`}
        confirmLabel="Revoke Certificate"
        loading={revoking}
        onConfirm={handleConfirmRevoke}
        onCancel={() => {
          setRevokeTarget(null);
          setRevokeReason("");
        }}
      >
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Revocation Reason (Optional, stored in audit log)
          </label>
          <textarea
            rows={2}
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            placeholder="e.g. Duplicate issuance, spelling error, or withdrawn credential"
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-200"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
