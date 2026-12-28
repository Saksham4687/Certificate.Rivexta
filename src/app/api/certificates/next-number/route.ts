import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await auth.supabase.rpc("get_next_certificate_number");
  if (error) {
    return NextResponse.json({ nextNumber: 1010 });
  }

  return NextResponse.json({ nextNumber: Number(data ?? 1010) });
}
