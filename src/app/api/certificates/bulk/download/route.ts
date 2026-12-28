import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { fetchCompanySettings } from "@/lib/settings";
import {
  generateCertificatesZipBuffer,
  generateCombinedPdfBytes,
} from "@/lib/pdf-generator";
import { getVerifyBaseUrl } from "@/lib/validation";
import type { CertificateRecord, CertificateRenderData } from "@/lib/types";

export const dynamic = "force-dynamic";

const downloadSchema = z.object({
  mode: z.enum(["combined", "zip"]),
  batchId: z.string().uuid().optional(),
  ids: z.array(z.string().uuid()).min(1).max(150).optional(),
});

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

  const parsed = downloadSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.batchId && !parsed.data.ids?.length)) {
    return NextResponse.json(
      { error: "Provide mode ('combined' | 'zip') and either batchId or ids." },
      { status: 400 }
    );
  }

  let query = auth.supabase
    .from("certificates")
    .select("*")
    .order("certificate_number", { ascending: true });

  if (parsed.data.batchId) {
    query = query.eq("batch_id", parsed.data.batchId);
  } else if (parsed.data.ids) {
    query = query.in("id", parsed.data.ids);
  }

  const [{ data, error }, settings] = await Promise.all([
    query,
    fetchCompanySettings(auth.supabase),
  ]);

  if (error || !data || data.length === 0) {
    return NextResponse.json(
      { error: "No matching certificates found." },
      { status: 404 }
    );
  }

  const verifyBaseUrl = getVerifyBaseUrl();
  const renderItems: CertificateRenderData[] = (data as CertificateRecord[]).map(
    (cert) => ({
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
      verifyBaseUrl,
    })
  );

  try {
    if (parsed.data.mode === "combined") {
      const pdfBytes = await generateCombinedPdfBytes(renderItems);
      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="Rivexta_Certificates_Batch_${renderItems.length}.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const zipBuffer = await generateCertificatesZipBuffer(renderItems);
    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="Rivexta_Certificates_ZIP_${renderItems.length}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[bulk:download]", err);
    return NextResponse.json(
      { error: "Failed to build downloadable archive." },
      { status: 500 }
    );
  }
}
