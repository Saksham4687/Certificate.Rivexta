import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`verify:${ip}`, 40, 60_000);

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a minute and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();
  const numberRaw = searchParams.get("number")?.trim();

  if (!token && !numberRaw) {
    return NextResponse.json(
      { error: "Provide a certificate number or verification token." },
      { status: 400 }
    );
  }

  try {
    const supabase = createPublicClient();

    if (token) {
      if (token.length < 20 || token.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(token)) {
        return NextResponse.json({ found: false, status: "INVALID" }, { status: 200 });
      }
      const { data, error } = await supabase.rpc("verify_certificate_by_token", {
        p_token: token,
      });
      if (error) {
        console.error("[verify:token]", error);
        return NextResponse.json(
          { error: "Unable to verify certificate right now." },
          { status: 500 }
        );
      }
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        return NextResponse.json({ found: false, status: "INVALID" }, { status: 200 });
      }
      return NextResponse.json({
        found: true,
        status: row.certificate_status,
        certificate: row,
      });
    }

    const parsedNum = Number(numberRaw?.replace(/^RVX-?/i, "").replace(/^#/, ""));
    if (!Number.isInteger(parsedNum) || parsedNum < 1000) {
      return NextResponse.json({ found: false, status: "INVALID" }, { status: 200 });
    }

    const { data, error } = await supabase.rpc("verify_certificate_by_number", {
      p_number: parsedNum,
    });
    if (error) {
      console.error("[verify:number]", error);
      return NextResponse.json(
        { error: "Unable to verify certificate right now." },
        { status: 500 }
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      return NextResponse.json({ found: false, status: "INVALID" }, { status: 200 });
    }

    return NextResponse.json({
      found: true,
      status: row.certificate_status,
      certificate: row,
    });
  } catch (err) {
    console.error("[verify:error]", err);
    return NextResponse.json(
      { error: "Verification service unavailable." },
      { status: 500 }
    );
  }
}
