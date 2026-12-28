import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { generateCertificatePdfBytes } from "@/lib/pdf-generator";
import { certificateSchema, getVerifyBaseUrl, sanitizeFilename } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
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

  const parsed = certificateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Complete recipient name, topic, rank, and issue date first.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const [settings, { data: nextNumData }] = await Promise.all([
    fetchCompanySettings(auth.supabase),
    auth.supabase.rpc("get_next_certificate_number"),
  ]);

  const input = parsed.data;
  const previewNumber = Number(nextNumData ?? 1010);

  try {
    const pdfBytes = await generateCertificatePdfBytes({
      certificateNumber: `${previewNumber} (PREVIEW)`,
      verificationToken: undefined,
      recipientName: input.recipient_name,
      courseTopic: input.course_topic,
      achievementRank: input.achievement_rank,
      issueDate: input.issue_date,
      description: input.description || settings.default_description,
      signatoryName: input.signatory_name || settings.default_signatory_name,
      signatoryDesignation:
        input.signatory_designation || settings.default_signatory_designation,
      certificateType: input.certificate_type || settings.default_certificate_type,
      companyName: settings.company_name,
      websiteUrl: settings.website_url,
      logoUrl: settings.logo_url,
      showRankBadge: settings.show_rank_badge,
      showWatermark: settings.show_watermark,
      verifyBaseUrl: getVerifyBaseUrl(),
    });

    const filename = `Rivexta_PREVIEW_${sanitizeFilename(input.recipient_name)}_${input.achievement_rank}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[pdf:preview]", err);
    return NextResponse.json(
      { error: "Failed to generate preview PDF." },
      { status: 500 }
    );
  }
}
