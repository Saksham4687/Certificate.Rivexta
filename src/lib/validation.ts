import { z } from "zod";
import type { AchievementRank } from "./types";

export const ACHIEVEMENT_RANK_VALUES = [
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
] as const;

export const certificateSchema = z.object({
  recipient_name: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters")
    .max(120, "Recipient name is too long"),
  course_topic: z
    .string()
    .trim()
    .min(2, "Course / Training / Project topic is required")
    .max(160, "Topic must be 160 characters or fewer"),
  achievement_rank: z.enum(ACHIEVEMENT_RANK_VALUES, {
    errorMap: () => ({ message: "Please select BRONZE, SILVER, GOLD, or PLATINUM" }),
  }),
  issue_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Issue date must be in YYYY-MM-DD format"),
  description: z.string().trim().max(900).optional().or(z.literal("")),
  signatory_name: z.string().trim().max(100).optional().or(z.literal("")),
  signatory_designation: z.string().trim().max(80).optional().or(z.literal("")),
  certificate_type: z.string().trim().max(60).optional().or(z.literal("")),
});

export type CertificateFormInput = z.infer<typeof certificateSchema>;

export const bulkBatchSchema = z.object({
  source_type: z.enum(["MANUAL", "CSV", "XLSX"]).default("MANUAL"),
  items: z
    .array(certificateSchema)
    .min(1, "Add at least one recipient")
    .max(250, "Maximum 250 certificates per batch"),
});

export const settingsSchema = z.object({
  company_name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(120).default("Building Intelligence Solutions"),
  website_url: z.string().trim().url("Enter a valid website URL"),
  contact_email: z.string().trim().email("Enter a valid contact email"),
  logo_url: z.string().trim().url().optional().nullable().or(z.literal("")),
  default_signatory_name: z.string().trim().min(2).max(100),
  default_signatory_designation: z.string().trim().min(2).max(80),
  default_certificate_type: z.string().trim().min(2).max(60),
  default_description: z.string().trim().min(20).max(900),
  default_issue_date_mode: z.enum(["today", "custom"]).default("today"),
  custom_default_issue_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  show_rank_badge: z.boolean().default(true),
  show_watermark: z.boolean().default(true),
});

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return `${day} ${months[month] ?? ""} ${year}`;
}

export function getTodayISODate(): string {
  const now = new Date();
  const ist = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
  );
  const y = ist.getFullYear();
  const m = String(ist.getMonth() + 1).padStart(2, "0");
  const d = String(ist.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizeDateInput(raw: string): string | null {
  const value = String(raw || "").trim();
  if (!value) return null;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const dt = new Date(`${value}T00:00:00Z`);
    return Number.isNaN(dt.getTime()) ? null : value;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/.exec(value);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const candidate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dt = new Date(`${candidate}T00:00:00Z`);
    if (
      Number.isNaN(dt.getTime()) ||
      dt.getUTCMonth() + 1 !== month ||
      dt.getUTCDate() !== day
    ) {
      return null;
    }
    return candidate;
  }

  // Fallback for Excel date serial numbers
  if (/^\d{5}$/.test(value)) {
    const serial = Number(value);
    const epoch = new Date(Date.UTC(1899, 11, 30));
    epoch.setUTCDate(epoch.getUTCDate() + serial);
    if (!Number.isNaN(epoch.getTime())) {
      return epoch.toISOString().slice(0, 10);
    }
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

export function normalizeRankInput(raw: string): AchievementRank | null {
  const up = String(raw || "").trim().toUpperCase();
  if (
    up === "BRONZE" ||
    up === "SILVER" ||
    up === "GOLD" ||
    up === "PLATINUM"
  ) {
    return up;
  }
  return null;
}

export function getVerifyBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "https://certificates.rivexta.com";
  return configured.replace(/\/$/, "");
}

export function buildVerificationUrl(
  token: string,
  baseUrl?: string
): string {
  const base = (baseUrl || getVerifyBaseUrl()).replace(/\/$/, "");
  return `${base}/verify/${encodeURIComponent(token)}`;
}

export function sanitizeFilename(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9\s_-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60) || "Certificate";
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
