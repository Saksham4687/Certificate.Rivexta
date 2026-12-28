export type AchievementRank = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
export type CertificateStatus = "VALID" | "REVOKED";
export type AdminRole = "super_admin" | "admin";

export interface CertificateRecord {
  id: string;
  certificate_number: number;
  verification_token: string;
  recipient_name: string;
  course_topic: string;
  certificate_type: string;
  achievement_rank: AchievementRank;
  issue_date: string; // YYYY-MM-DD
  description: string;
  signatory_name: string;
  signatory_designation: string;
  certificate_status: CertificateStatus;
  batch_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
  revocation_reason: string | null;
}

export interface PublicVerificationResult {
  certificate_number: number;
  recipient_name: string;
  course_topic: string;
  certificate_type: string;
  achievement_rank: AchievementRank;
  issue_date: string;
  signatory_name: string;
  signatory_designation: string;
  certificate_status: CertificateStatus;
  revoked_at: string | null;
  company_name: string;
  website_url: string;
  contact_email: string;
  logo_url: string | null;
}

export interface CompanySettings {
  id: number;
  company_name: string;
  tagline: string;
  website_url: string;
  contact_email: string;
  logo_url: string | null;
  default_signatory_name: string;
  default_signatory_designation: string;
  default_certificate_type: string;
  default_description: string;
  default_issue_date_mode: "today" | "custom";
  custom_default_issue_date: string | null;
  show_rank_badge: boolean;
  show_watermark: boolean;
  updated_by: string | null;
  updated_at: string;
}

export interface DashboardStats {
  total_certificates: number;
  valid_certificates: number;
  revoked_certificates: number;
  generated_today: number;
  bronze_count: number;
  silver_count: number;
  gold_count: number;
  platinum_count: number;
}

export interface AdminProfile {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

export interface AuditLogEntry {
  id: number;
  certificate_id: string | null;
  action: "GENERATED" | "BULK_GENERATED" | "REVOKED" | "UPDATED" | "SETTINGS_UPDATED";
  performed_by: string | null;
  performed_by_email: string | null;
  additional_details: Record<string, unknown>;
  created_at: string;
}

export interface CertificateRenderData {
  certificateNumber?: number | string;
  verificationToken?: string;
  recipientName: string;
  courseTopic: string;
  achievementRank: AchievementRank;
  issueDate: string; // YYYY-MM-DD
  description: string;
  signatoryName: string;
  signatoryDesignation?: string;
  certificateType?: string;
  companyName?: string;
  websiteUrl?: string;
  logoUrl?: string | null;
  showRankBadge?: boolean;
  showWatermark?: boolean;
  verifyBaseUrl?: string;
}
