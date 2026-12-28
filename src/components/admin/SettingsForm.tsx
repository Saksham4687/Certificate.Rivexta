"use client";

import { useState, useRef } from "react";
import { Save, Upload, Loader2, ShieldCheck, RotateCcw } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import type { CompanySettings } from "@/lib/types";

export function SettingsForm({
  initialSettings,
}: {
  initialSettings: CompanySettings;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<CompanySettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const update = <K extends keyof CompanySettings>(
    key: K,
    value: CompanySettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/settings/logo", {
        method: "POST",
        body: fd,
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error("Logo upload failed", payload.error);
        return;
      }
      update("logo_url", payload.logo_url);
      toast.success("Logo uploaded", "Click Save Settings to persist.");
    } catch {
      toast.error("Upload error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: form.company_name,
          tagline: form.tagline,
          website_url: form.website_url,
          contact_email: form.contact_email,
          logo_url: form.logo_url || "",
          default_signatory_name: form.default_signatory_name,
          default_signatory_designation: form.default_signatory_designation,
          default_certificate_type: form.default_certificate_type,
          default_description: form.default_description,
          default_issue_date_mode: form.default_issue_date_mode,
          custom_default_issue_date: form.custom_default_issue_date || "",
          show_rank_badge: form.show_rank_badge,
          show_watermark: form.show_watermark,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error("Save failed", payload.error || "Check input values.");
        return;
      }
      setForm(payload.settings);
      toast.success(
        "Settings saved",
        "Previously issued certificates retain their original details."
      );
    } catch {
      toast.error("Network error while saving settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
            Platform Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure organization branding, default signatory, and certificate
            design preferences.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#062957] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0B3466] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4 text-[#E8CB6D]" />
          )}
          Save Settings
        </button>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E78E0]" />
        <span>
          <strong>Immutability guarantee:</strong> Updating signatory details or
          default descriptions applies only to <em>newly generated</em>{" "}
          certificates. Previously issued certificates retain their original
          values permanently.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Company Branding */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#062957]">
            Company Information & Branding
          </h2>

          <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.logo_url || "/branding/rivexta-logo.png"}
                alt="Company Logo"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Company Logo</p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#062957] hover:bg-slate-100 disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Logo
                </button>
                {form.logo_url && (
                  <button
                    type="button"
                    onClick={() => update("logo_url", null)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Official
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Company Name
            </label>
            <input
              type="text"
              required
              value={form.company_name}
              onChange={(e) => update("company_name", e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Tagline
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => update("tagline", e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Website URL
              </label>
              <input
                type="url"
                required
                value={form.website_url}
                onChange={(e) => update("website_url", e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Contact Email
              </label>
              <input
                type="email"
                required
                value={form.contact_email}
                onChange={(e) => update("contact_email", e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
              />
            </div>
          </div>
        </div>

        {/* Signatory & Certificate Defaults */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#062957]">
            Signatory & Certificate Defaults
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Authorized Signatory Name
              </label>
              <input
                type="text"
                required
                value={form.default_signatory_name}
                onChange={(e) =>
                  update("default_signatory_name", e.target.value)
                }
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Signatory Designation
              </label>
              <input
                type="text"
                required
                value={form.default_signatory_designation}
                onChange={(e) =>
                  update("default_signatory_designation", e.target.value)
                }
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Default Certificate Subheading
            </label>
            <input
              type="text"
              required
              value={form.default_certificate_type}
              onChange={(e) =>
                update("default_certificate_type", e.target.value)
              }
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Default Certificate Description
            </label>
            <textarea
              rows={4}
              required
              value={form.default_description}
              onChange={(e) => update("default_description", e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed outline-none focus:border-[#1E78E0]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Default Issue Date Mode
              </label>
              <select
                value={form.default_issue_date_mode}
                onChange={(e) =>
                  update(
                    "default_issue_date_mode",
                    e.target.value as "today" | "custom"
                  )
                }
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold outline-none focus:border-[#1E78E0]"
              >
                <option value="today">Today&apos;s Date (IST)</option>
                <option value="custom">Fixed Custom Date</option>
              </select>
            </div>
            {form.default_issue_date_mode === "custom" && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Custom Default Date
                </label>
                <input
                  type="date"
                  value={form.custom_default_issue_date || ""}
                  onChange={(e) =>
                    update("custom_default_issue_date", e.target.value || null)
                  }
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-[#1E78E0]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.show_rank_badge}
                onChange={(e) => update("show_rank_badge", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#062957]"
              />
              Show Achievement Rank Badge
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.show_watermark}
                onChange={(e) => update("show_watermark", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#062957]"
              />
              Show Background Watermark
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}
