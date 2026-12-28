import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import { generateCertificatePdfBytes } from "@/lib/pdf-generator";
import { getVerifyBaseUrl, sanitizeFilename } from "@/lib/validation";
import type { CertificateRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid certificate ID" }, { status: 400 });
  }

  const [{ data, error }, settings] = await Promise.all([
    auth.supabase.from("certificates").select("*").eq("id", id).maybeSingle(),
    fetchCompanySettings(auth.supabase),
  ]);

  if (error || !data) {
    return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  }

  const cert = data as CertificateRecord;

  try {
    const pdfBytes = await generateCertificatePdfBytes({
      certificateNumber: cert.certificate_number,
      verificationToken: cert.verification_token,
      recipientName: cert.recipient_name,
      courseTopic: cert.course_topic,
      achievementRank: cert.achievement_rank,
      issueDate: cert.issue_date,
      description: cert.description,
      signatoryName: cert.signatory_name,
      signatoryDesignation: cert.signatory_designation,
      certificateType: cert.certificate_type,
      companyName: settings.company_name,
      websiteUrl: settings.website_url,
      logoUrl: settings.logo_url,
      showRankBadge: settings.show_rank_badge,
      showWatermark: settings.show_watermark,
      verifyBaseUrl: getVerifyBaseUrl(),
    });

    const filename = `Rivexta_${cert.certificate_number}_${sanitizeFilename(cert.recipient_name)}_${cert.achievement_rank}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[pdf:single]", err);
    return NextResponse.json(
      { error: "Failed to render certificate PDF." },
      { status: 500 }
    );
  }
}
