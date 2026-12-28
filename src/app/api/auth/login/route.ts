import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email or password." },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (signInError || !data.user) {
      return NextResponse.json(
        { error: signInError?.message || "Invalid email or password." },
        { status: 401 }
      );
    }

    const { data: admin, error: adminError } = await supabase
      .from("admins")
      .select("id, email, full_name, role, is_active")
      .eq("id", data.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (adminError || !admin) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "This account is not authorized as an active Rivexta administrator.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, admin });
  } catch (err) {
    console.error("[auth:login]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Authentication error: ${err.message}`
            : "Unable to reach authentication service.",
      },
      { status: 500 }
    );
  }
}
