import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";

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

  const [{ data: cert, error: certErr }, { data: logs }] = await Promise.all([
    auth.supabase.from("certificates").select("*").eq("id", id).maybeSingle(),
    auth.supabase
      .from("certificate_audit_logs")
      .select("*")
      .eq("certificate_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (certErr) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  if (!cert) {
    return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  }

  return NextResponse.json({ certificate: cert, auditLogs: logs ?? [] });
}
