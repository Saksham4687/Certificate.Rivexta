import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { bulkBatchSchema } from "@/lib/validation";
import type { CertificateRecord } from "@/lib/types";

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

  const parsed = bulkBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { source_type, items } = parsed.data;

  // Create batch record first so generated certificates persist safely even if a later row fails
  const { data: batch, error: batchError } = await auth.supabase
    .from("bulk_batches")
    .insert({
      created_by: auth.admin.id,
      source_type,
      total_count: items.length,
      success_count: 0,
      failed_count: 0,
      status: "PROCESSING",
    })
    .select()
    .single();

  if (batchError || !batch) {
    console.error("[bulk:create_batch]", batchError);
    return NextResponse.json(
      { error: "Failed to initialize bulk generation batch." },
      { status: 500 }
    );
  }

  const succeeded: CertificateRecord[] = [];
  const failed: Array<{ index: number; recipient_name: string; error: string }> = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const { data: cert, error: certErr } = await auth.supabase.rpc(
      "issue_certificate",
      {
        p_recipient_name: item.recipient_name,
        p_course_topic: item.course_topic,
        p_achievement_rank: item.achievement_rank,
        p_issue_date: item.issue_date,
        p_description: item.description || null,
        p_signatory_name: item.signatory_name || null,
        p_signatory_designation: item.signatory_designation || null,
        p_certificate_type: item.certificate_type || null,
        p_batch_id: batch.id,
        p_action: "BULK_GENERATED",
      }
    );

    if (certErr || !cert) {
      failed.push({
        index: i + 1,
        recipient_name: item.recipient_name,
        error: certErr?.message || "Failed to insert certificate",
      });
    } else {
      succeeded.push(cert as CertificateRecord);
    }
  }

  const finalStatus =
    succeeded.length === items.length
      ? "COMPLETED"
      : succeeded.length === 0
        ? "FAILED"
        : "PARTIAL";

  await auth.supabase
    .from("bulk_batches")
    .update({
      success_count: succeeded.length,
      failed_count: failed.length,
      status: finalStatus,
      completed_at: new Date().toISOString(),
    })
    .eq("id", batch.id);

  return NextResponse.json({
    batchId: batch.id,
    status: finalStatus,
    total: items.length,
    succeededCount: succeeded.length,
    failedCount: failed.length,
    certificates: succeeded,
    failures: failed,
  });
}
