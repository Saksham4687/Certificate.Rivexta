import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await fetchCompanySettings(auth.supabase);
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const payload = {
    id: 1,
    ...parsed.data,
    logo_url: parsed.data.logo_url || null,
    custom_default_issue_date: parsed.data.custom_default_issue_date || null,
    updated_by: auth.admin.id,
  };

  const { data, error } = await auth.supabase
    .from("company_settings")
    .upsert(payload, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("[settings:PUT]", error);
    return NextResponse.json(
      { error: "Failed to save company settings." },
      { status: 500 }
    );
  }

  await auth.supabase.from("certificate_audit_logs").insert({
    certificate_id: null,
    action: "SETTINGS_UPDATED",
    performed_by: auth.admin.id,
    performed_by_email: auth.admin.email,
    additional_details: {
      company_name: payload.company_name,
      default_signatory_name: payload.default_signatory_name,
    },
  });

  return NextResponse.json({ settings: data });
}
