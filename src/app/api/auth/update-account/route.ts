import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const updateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("password"),
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128),
  }),
  z.object({
    action: z.literal("email"),
    currentPassword: z.string().min(1, "Current password is required."),
    newEmail: z.string().trim().email("Enter a valid email address."),
  }),
  z.object({
    action: z.literal("send_reset"),
  }),
]);

export async function POST(request: Request) {
  const auth = await getAuthenticatedAdmin();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed." },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const supabase = await createClient();

  if (payload.action === "send_reset") {
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      new URL(request.url).origin;
    const { error } = await supabase.auth.resetPasswordForEmail(
      auth.admin.email,
      {
        redirectTo: `${origin}/auth/callback?next=/admin/reset-password`,
      }
    );
    if (error) {
      return NextResponse.json(
        { error: error.message || "Could not send password reset email." },
        { status: 400 }
      );
    }
    return NextResponse.json({
      ok: true,
      message: `Password reset email sent to ${auth.admin.email}.`,
    });
  }

  // Re-verify the administrator's current password before sensitive credential updates
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: auth.admin.email,
    password: payload.currentPassword,
  });

  if (verifyErr) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 403 }
    );
  }

  if (payload.action === "password") {
    const { error: updateErr } = await supabase.auth.updateUser({
      password: payload.newPassword,
    });
    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || "Failed to update password." },
        { status: 400 }
      );
    }

    await supabase.from("certificate_audit_logs").insert({
      certificate_id: null,
      action: "SETTINGS_UPDATED",
      performed_by: auth.admin.id,
      performed_by_email: auth.admin.email,
      additional_details: { event: "ADMIN_PASSWORD_CHANGED" },
    });

    return NextResponse.json({
      ok: true,
      message: "Administrator password updated successfully.",
    });
  }

  // action === "email"
  const newEmail = payload.newEmail.toLowerCase();
  if (newEmail === auth.admin.email.toLowerCase()) {
    return NextResponse.json(
      { error: "New email matches your current administrator email." },
      { status: 400 }
    );
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    new URL(request.url).origin;

  const { error: emailErr } = await supabase.auth.updateUser(
    { email: newEmail },
    { emailRedirectTo: `${origin}/auth/callback?next=/admin/account` }
  );

  if (emailErr) {
    return NextResponse.json(
      { error: emailErr.message || "Failed to initiate email change." },
      { status: 400 }
    );
  }

  await supabase.from("certificate_audit_logs").insert({
    certificate_id: null,
    action: "SETTINGS_UPDATED",
    performed_by: auth.admin.id,
    performed_by_email: auth.admin.email,
    additional_details: {
      event: "ADMIN_EMAIL_CHANGE_REQUESTED",
      new_email: newEmail,
    },
  });

  return NextResponse.json({
    ok: true,
    message:
      "Confirmation link sent. Open the verification email to finalize your new administrator email address.",
  });
}
