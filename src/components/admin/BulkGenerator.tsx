"use client";

import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import {
  Plus,
  Trash2,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileArchive,
  FileText,
  Sparkles,
} from "lucide-react";
import { RankBadge } from "@/components/ui/RankBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import {
  getTodayISODate,
  normalizeDateInput,
  normalizeRankInput,
} from "@/lib/validation";
import type {
  AchievementRank,
  CertificateRecord,
  CompanySettings,
} from "@/lib/types";

interface BulkRow {
  rowId: string;
  recipient_name: string;
  course_topic: string;
  achievement_rank: AchievementRank | "";
  issue_date: string;
  error?: string | null;
}

function validateRow(row: BulkRow): string | null {
  if (!row.recipient_name.trim() || row.recipient_name.trim().length < 2) {
    return "Recipient name is required (min 2 chars)";
  }
  if (!row.course_topic.trim() || row.course_topic.trim().length < 2) {
    return "Course / topic is required";
  }
  if (!row.achievement_rank) {
    return "Select rank (BRONZE, SILVER, GOLD, PLATINUM)";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.issue_date)) {
    return "Invalid issue date (use YYYY-MM-DD or DD-MM-YYYY)";
  }
  return null;
}

export function BulkGenerator({ settings }: { settings: CompanySettings }) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const defaultDate =
    settings.default_issue_date_mode === "custom" &&
    settings.custom_default_issue_date
      ? settings.custom_default_issue_date
      : getTodayISODate();

  const [mode, setMode] = useState<"MANUAL" | "UPLOAD">("MANUAL");
  const [sourceType, setSourceType] = useState<"MANUAL" | "CSV" | "XLSX">(
    "MANUAL"
  );
  const [rows, setRows] = useState<BulkRow[]>([
    {
      rowId: "row-1",
      recipient_name: "",
      course_topic: "",
      achievement_rank: "",
      issue_date: defaultDate,
    },
  ]);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<{
    total: number;
    succeeded: CertificateRecord[];
    failures: Array<{ index: number; recipient_name: string; error: string }>;
  } | null>(null);
  const [downloading, setDownloading] = useState<"combined" | "zip" | null>(
    null
  );

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowId: `row-${Date.now()}-${prev.length}`,
        recipient_name: "",
        course_topic: prev[prev.length - 1]?.course_topic || "",
        achievement_rank: "",
        issue_date: defaultDate,
      },
    ]);
  };

  const updateRow = (rowId: string, patch: Partial<BulkRow>) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.rowId !== rowId) return row;
        const updated = { ...row, ...patch };
        updated.error = validateRow(updated);
        return updated;
      })
    );
  };

  const removeRow = (rowId: string) => {
    setRows((prev) =>
      prev.length <= 1 ? prev : prev.filter((r) => r.rowId !== rowId)
    );
  };

  const downloadSampleCsv = () => {
    const csv = [
      "Name,Topic,Rank,Issue Date",
      "Rahul Sharma,Full Stack Web Development,GOLD,28-12-2026",
      "Priya Patil,Python Programming,SILVER,28-12-2026",
      "Amit Verma,Data Analytics,BRONZE,28-12-2026",
      "Neha Kulkarni,AI & Machine Learning,PLATINUM,28-12-2026",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rivexta_bulk_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["csv", "xlsx", "xls"].includes(ext)) {
      toast.error("Unsupported file", "Upload a .csv, .xlsx, or .xls file.");
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        firstSheet,
        { defval: "", raw: false }
      );

      if (rawRows.length === 0) {
        toast.error("Empty file", "No recipient rows were found.");
        return;
      }

      if (rawRows.length > 250) {
        toast.error(
          "Batch too large",
          "Please upload up to 250 rows per batch for free-tier reliability."
        );
        return;
      }

      const pick = (obj: Record<string, unknown>, keys: string[]) => {
        for (const key of Object.keys(obj)) {
          const normalized = key.trim().toLowerCase().replace(/[^a-z]/g, "");
          if (keys.includes(normalized)) {
            return String(obj[key] ?? "").trim();
          }
        }
        return "";
      };

      const parsedRows: BulkRow[] = rawRows.map((rec, idx) => {
        const name = pick(rec, ["name", "recipientname", "studentname", "recipient", "student"]);
        const topic = pick(rec, ["topic", "course", "coursetopic", "program", "programme", "projecttopic"]);
        const rawRank = pick(rec, ["rank", "achievementrank", "tier", "grade"]);
        const rawDate = pick(rec, ["issuedate", "date", "dateofissue"]);

        const normalizedRank = normalizeRankInput(rawRank) || "";
        const normalizedDate = rawDate
          ? normalizeDateInput(rawDate) || ""
          : defaultDate;

        const row: BulkRow = {
          rowId: `upload-${Date.now()}-${idx}`,
          recipient_name: name,
          course_topic: topic,
          achievement_rank: normalizedRank,
          issue_date: normalizedDate,
        };
        row.error = validateRow(row);
        return row;
      });

      setRows(parsedRows);
      setSourceType(ext === "csv" ? "CSV" : "XLSX");
      setResult(null);
      const invalidCount = parsedRows.filter((r) => r.error).length;
      if (invalidCount > 0) {
        toast.info(
          `Loaded ${parsedRows.length} rows`,
          `${invalidCount} row(s) need corrections before generating.`
        );
      } else {
        toast.success(
          `Loaded ${parsedRows.length} valid rows`,
          "Review the table below and click Generate Batch."
        );
      }
    } catch {
      toast.error("Failed to parse file", "Ensure the file is a valid CSV or Excel workbook.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const validatedRows = rows.map((r) => ({ ...r, error: validateRow(r) }));
  const invalidCount = validatedRows.filter((r) => r.error).length;
  const validRows = validatedRows.filter((r) => !r.error);

  const handleOpenConfirm = () => {
    setRows(validatedRows);
    if (invalidCount > 0) {
      toast.error(
        "Fix validation errors first",
        `${invalidCount} row(s) contain missing or invalid fields.`
      );
      return;
    }
    if (validRows.length === 0) {
      toast.error("Add at least one recipient");
      return;
    }
    setConfirmOpen(true);
  };

  const handleGenerateBatch = async () => {
    setConfirmOpen(false);
    setProcessing(true);
    setResult(null);

    const chunkSize = 15;
    const allSucceeded: CertificateRecord[] = [];
    const allFailures: Array<{
      index: number;
      recipient_name: string;
      error: string;
    }> = [];

    setProgress({ done: 0, total: validRows.length });

    try {
      for (let i = 0; i < validRows.length; i += chunkSize) {
        const chunk = validRows.slice(i, i + chunkSize);
        const res = await fetch("/api/certificates/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source_type: sourceType,
            items: chunk.map((r) => ({
              recipient_name: r.recipient_name.trim(),
              course_topic: r.course_topic.trim(),
              achievement_rank: r.achievement_rank,
              issue_date: r.issue_date,
            })),
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          chunk.forEach((r, idx) => {
            allFailures.push({
              index: i + idx + 1,
              recipient_name: r.recipient_name,
              error: payload.error || "Chunk failed",
            });
          });
        } else {
          if (Array.isArray(payload.certificates)) {
            allSucceeded.push(...payload.certificates);
          }
          if (Array.isArray(payload.failures)) {
            payload.failures.forEach(
              (f: { index: number; recipient_name: string; error: string }) => {
                allFailures.push({
                  ...f,
                  index: i + f.index,
                });
              }
            );
          }
        }
        setProgress({
          done: Math.min(validRows.length, i + chunk.length),
          total: validRows.length,
        });
      }

      setResult({
        total: validRows.length,
        succeeded: allSucceeded,
        failures: allFailures,
      });

      if (allSucceeded.length > 0) {
        toast.success(
          `Generated ${allSucceeded.length} of ${validRows.length} certificates`,
          "You can now download the combined PDF or ZIP archive."
        );
      } else {
        toast.error("Batch generation failed");
      }
    } catch {
      toast.error("Connection interrupted", `${allSucceeded.length} records already saved.`);
      setResult({
        total: validRows.length,
        succeeded: allSucceeded,
        failures: allFailures,
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleBulkDownload = async (dlMode: "combined" | "zip") => {
    if (!result?.succeeded.length) return;
    setDownloading(dlMode);
    try {
      const res = await fetch("/api/certificates/bulk/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: dlMode,
          ids: result.succeeded.map((c) => c.id),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error("Download failed", err.error || "Try a smaller batch size.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        dlMode === "combined"
          ? `Rivexta_Certificates_${result.succeeded.length}.pdf`
          : `Rivexta_Certificates_${result.succeeded.length}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(
        dlMode === "combined" ? "Combined PDF ready" : "ZIP archive ready"
      );
    } catch {
      toast.error("Download error");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
          Bulk Certificate Generation
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Generate multiple certificates sequentially via manual entry or
          CSV/Excel upload, then download as a combined PDF or ZIP archive.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setMode("MANUAL");
            setSourceType("MANUAL");
          }}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            mode === "MANUAL"
              ? "bg-[#062957] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Option A: Manual Bulk Entry
        </button>
        <button
          type="button"
          onClick={() => setMode("UPLOAD")}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            mode === "UPLOAD"
              ? "bg-[#062957] text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Option B: CSV / Excel Upload
        </button>
      </div>

      {/* Upload Dropzone */}
      {mode === "UPLOAD" && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center transition hover:border-[#1E78E0]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E78E0]/10 text-[#1E78E0]">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-sm font-bold text-[#062957]">
            Upload CSV or Excel File (.csv, .xlsx, .xls)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Expected columns:{" "}
            <strong className="text-slate-700">
              Name | Topic | Rank | Issue Date
            </strong>{" "}
            (ranks: BRONZE, SILVER, GOLD, PLATINUM)
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E78E0] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B65C0]"
            >
              <Upload className="h-4 w-4" />
              Choose File
            </button>
            <button
              type="button"
              onClick={downloadSampleCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#062957] hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download Sample CSV
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {processing && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5">
          <div className="flex items-center justify-between text-sm font-bold text-[#062957]">
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#1E78E0]" />
              Processing batch on server...
            </span>
            <span>
              {progress.done} / {progress.total}
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-[#1E78E0] transition-all duration-300"
              style={{
                width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Completion Summary */}
      {result && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="text-base font-extrabold">
                  Batch Generation Complete
                </h2>
              </div>
              <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                <span>
                  Total: <strong className="text-slate-900">{result.total}</strong>
                </span>
                <span>
                  Generated:{" "}
                  <strong className="text-emerald-700">
                    {result.succeeded.length}
                  </strong>
                </span>
                <span>
                  Failed:{" "}
                  <strong className="text-rose-600">
                    {result.failures.length}
                  </strong>
                </span>
              </div>
            </div>

            {result.succeeded.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={downloading !== null}
                  onClick={() => handleBulkDownload("combined")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#062957] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0B3466] disabled:opacity-60"
                >
                  {downloading === "combined" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4 text-[#E8CB6D]" />
                  )}
                  Download Combined PDF
                </button>
                <button
                  type="button"
                  disabled={downloading !== null}
                  onClick={() => handleBulkDownload("zip")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E78E0] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B65C0] disabled:opacity-60"
                >
                  {downloading === "zip" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileArchive className="h-4 w-4" />
                  )}
                  Download ZIP (Individual PDFs)
                </button>
              </div>
            )}
          </div>

          {result.failures.length > 0 && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <strong>Failed rows:</strong>
              <ul className="mt-1 list-disc pl-5">
                {result.failures.map((f, i) => (
                  <li key={i}>
                    Row {f.index} ({f.recipient_name}): {f.error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.succeeded.length > 0 && (
            <div className="mt-4 max-h-60 overflow-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Cert No.</th>
                    <th className="px-4 py-2.5">Recipient</th>
                    <th className="px-4 py-2.5">Topic</th>
                    <th className="px-4 py-2.5">Rank</th>
                    <th className="px-4 py-2.5 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.succeeded.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2 font-bold text-[#062957]">
                        #{c.certificate_number}
                      </td>
                      <td className="px-4 py-2 font-medium">{c.recipient_name}</td>
                      <td className="px-4 py-2 text-slate-600">{c.course_topic}</td>
                      <td className="px-4 py-2">
                        <RankBadge rank={c.achievement_rank} />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <a
                          href={`/api/certificates/${c.id}/pdf`}
                          className="font-bold text-[#1E78E0] hover:underline"
                        >
                          Download
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Editable Preview Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-[#062957]">
              Recipients Preview ({rows.length})
            </h2>
            {invalidCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                <AlertCircle className="h-3.5 w-3.5" />
                {invalidCount} issue(s)
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-[#062957] hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Another Student
            </button>
            <button
              type="button"
              disabled={processing || rows.length === 0}
              onClick={handleOpenConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#062957] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B3466] disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E8CB6D]" />
              Generate {rows.length} Certificate{rows.length === 1 ? "" : "s"}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="w-10 px-4 py-3">#</th>
                <th className="px-3 py-3">Student / Recipient Name</th>
                <th className="px-3 py-3">Course / Training / Project Topic</th>
                <th className="w-40 px-3 py-3">Achievement Rank</th>
                <th className="w-40 px-3 py-3">Issue Date</th>
                <th className="w-14 px-4 py-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, idx) => (
                <tr
                  key={row.rowId}
                  className={row.error ? "bg-rose-50/40" : "hover:bg-slate-50/60"}
                >
                  <td className="px-4 py-2.5 font-bold text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      value={row.recipient_name}
                      onChange={(e) =>
                        updateRow(row.rowId, { recipient_name: e.target.value })
                      }
                      placeholder="Full Name"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-[#1E78E0]"
                    />
                    {row.error && (
                      <p className="mt-1 text-[10px] font-semibold text-rose-600">
                        {row.error}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      value={row.course_topic}
                      onChange={(e) =>
                        updateRow(row.rowId, { course_topic: e.target.value })
                      }
                      placeholder="Course or Project Topic"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-[#1E78E0]"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={row.achievement_rank}
                      onChange={(e) =>
                        updateRow(row.rowId, {
                          achievement_rank: e.target.value as AchievementRank | "",
                        })
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold outline-none focus:border-[#1E78E0]"
                    >
                      <option value="">Select Rank...</option>
                      <option value="BRONZE">BRONZE</option>
                      <option value="SILVER">SILVER</option>
                      <option value="GOLD">GOLD</option>
                      <option value="PLATINUM">PLATINUM</option>
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="date"
                      value={row.issue_date}
                      onChange={(e) =>
                        updateRow(row.rowId, { issue_date: e.target.value })
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-[#1E78E0]"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => removeRow(row.rowId)}
                      disabled={rows.length <= 1}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      title="Remove row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Bulk Certificate Issuance"
        description={`Generate ${validRows.length} official Rivexta certificate(s) with unique sequential numbers and QR verification tokens? Records are saved individually so partial progress is never lost.`}
        confirmLabel={`Generate ${validRows.length} Certificates`}
        loading={processing}
        onConfirm={handleGenerateBatch}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
