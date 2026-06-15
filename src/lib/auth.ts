import { redirect } from "next/navigation";
import { getSupabaseEnv } from "./supabase/config";
import { createClient } from "./supabase/server";
import type { Profile } from "@/types/domain";

export async function getCurrentProfile(): Promise<Profile | null> {
  if (!getSupabaseEnv().isConfigured) {
    return null;
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id,name,email,role,status,created_at,avatar_url")
    .eq("id", claimsData.claims.sub)
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }

  return profile;
}

export async function requireProfile(options?: { admin?: boolean }) {
  if (!getSupabaseEnv().isConfigured) {
    redirect("/login?config=missing");
  }

  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  if (profile.status !== "active") {
    redirect("/login?erro=bloqueado");
  }

  if (options?.admin && profile.role !== "admin") {
    redirect("/palpites?erro=admin");
  }

  return profile;
}
