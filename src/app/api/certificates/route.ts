import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { certificateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const rank = searchParams.get("rank")?.trim().toUpperCase() || "";
  const status = searchParams.get("status")?.trim().toUpperCase() || "";
  const dateFrom = searchParams.get("dateFrom")?.trim() || "";
  const dateTo = searchParams.get("dateTo")?.trim() || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(5, Number(searchParams.get("pageSize") || 15)));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = auth.supabase
    .from("certificates")
    .select("*", { count: "exact" })
    .order("certificate_number", { ascending: false })
    .range(from, to);

  if (rank && ["BRONZE", "SILVER", "GOLD", "PLATINUM"].includes(rank)) {
    query = query.eq("achievement_rank", rank);
  }
  if (status && ["VALID", "REVOKED"].includes(status)) {
    query = query.eq("certificate_status", status);
  }
  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    query = query.gte("issue_date", dateFrom);
  }
  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    query = query.lte("issue_date", dateTo);
  }
  if (search) {
    const clean = search.replace(/[%_,]/g, "");
    const numeric = Number(clean.replace(/^#/, ""));
    if (Number.isInteger(numeric) && numeric >= 1000) {
      query = query.or(
        `certificate_number.eq.${numeric},recipient_name.ilike.%${clean}%,course_topic.ilike.%${clean}%`
      );
    } else {
      query = query.or(
        `recipient_name.ilike.%${clean}%,course_topic.ilike.%${clean}%`
      );
    }
  }

  const { data, error, count } = await query;
  if (error) {
    console.error("[certificates:GET]", error);
    return NextResponse.json(
      { error: "Failed to load certificates." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    data: data ?? [],
    pagination: {
      page,
      pageSize,
      total: count ?? 0,
      totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
    },
  });
}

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
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { data, error } = await auth.supabase.rpc("issue_certificate", {
    p_recipient_name: input.recipient_name,
    p_course_topic: input.course_topic,
    p_achievement_rank: input.achievement_rank,
    p_issue_date: input.issue_date,
    p_description: input.description || null,
    p_signatory_name: input.signatory_name || null,
    p_signatory_designation: input.signatory_designation || null,
    p_certificate_type: input.certificate_type || null,
    p_batch_id: null,
    p_action: "GENERATED",
  });

  if (error) {
    console.error("[certificates:POST]", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate certificate." },
      { status: 500 }
    );
  }

  return NextResponse.json({ certificate: data }, { status: 201 });
}
