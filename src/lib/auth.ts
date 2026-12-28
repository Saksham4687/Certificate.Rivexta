import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { AdminProfile } from "./types";

/**
 * Strictly verifies the current session against Supabase Auth server (getUser)
 * AND confirms the user has an active record in public.admins.
 * Never trusts user_metadata or client-supplied role claims.
 */
export async function getAuthenticatedAdmin(): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>;
  admin: AdminProfile;
} | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: admin, error: adminError } = await supabase
    .from("admins")
    .select("id, email, full_name, role, is_active, created_at")
    .eq("id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (adminError || !admin) {
    return null;
  }

  return { supabase, admin: admin as AdminProfile };
}

export async function requireAdminPage() {
  const result = await getAuthenticatedAdmin();
  if (!result) {
    redirect("/admin/login");
  }
  return result;
}
