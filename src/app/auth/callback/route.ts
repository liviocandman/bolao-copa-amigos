import { NextResponse, type NextRequest } from "next/server";
import { getSafeAuthRedirectPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const authError = requestUrl.searchParams.get("error");
  const next = getSafeAuthRedirectPath(requestUrl.searchParams.get("next"));

  if (!getSupabaseEnv().isConfigured) {
    return NextResponse.redirect(new URL("/login?config=missing", requestUrl));
  }

  if (authError) {
    return NextResponse.redirect(new URL("/login?erro=auth", requestUrl));
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(new URL("/login?erro=auth", requestUrl));
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(new URL("/login?erro=auth", requestUrl));
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/login?erro=perfil", requestUrl));
    }
  }

  return NextResponse.redirect(new URL(next, requestUrl));
}
