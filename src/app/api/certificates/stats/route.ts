import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await auth.supabase.rpc("get_dashboard_stats");
  if (error) {
    console.error("[stats:GET]", error);
    return NextResponse.json(
      { error: "Failed to load dashboard statistics." },
      { status: 500 }
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({
    stats: {
      total_certificates: Number(row?.total_certificates ?? 0),
      valid_certificates: Number(row?.valid_certificates ?? 0),
      revoked_certificates: Number(row?.revoked_certificates ?? 0),
      generated_today: Number(row?.generated_today ?? 0),
      bronze_count: Number(row?.bronze_count ?? 0),
      silver_count: Number(row?.silver_count ?? 0),
      gold_count: Number(row?.gold_count ?? 0),
      platinum_count: Number(row?.platinum_count ?? 0),
    },
  });
}
