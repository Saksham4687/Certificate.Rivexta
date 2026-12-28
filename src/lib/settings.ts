import { DEFAULT_COMPANY } from "./constants";
import type { CompanySettings } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";

export function getFallbackSettings(): CompanySettings {
  return {
    id: 1,
    company_name: DEFAULT_COMPANY.name,
    tagline: DEFAULT_COMPANY.tagline,
    website_url: DEFAULT_COMPANY.website,
    contact_email: DEFAULT_COMPANY.email,
    logo_url: null,
    default_signatory_name: DEFAULT_COMPANY.defaultSignatoryName,
    default_signatory_designation: DEFAULT_COMPANY.defaultSignatoryDesignation,
    default_certificate_type: DEFAULT_COMPANY.defaultCertificateType,
    default_description: DEFAULT_COMPANY.defaultDescription,
    default_issue_date_mode: "today",
    custom_default_issue_date: null,
    show_rank_badge: true,
    show_watermark: true,
    updated_by: null,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchCompanySettings(
  supabase: SupabaseClient
): Promise<CompanySettings> {
  try {
    const { data, error } = await supabase
      .from("company_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return getFallbackSettings();
    }
    return data as CompanySettings;
  } catch {
    return getFallbackSettings();
  }
}
