import { NextResponse, type NextRequest } from "next/server";
import { getSafeAuthRedirectPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/config";

function getGoogleAvatarUrl(metadata: Record<string, unknown>) {
  const rawAvatarUrl =
    getStringMetadata(metadata.avatar_url) ??
    getStringMetadata(metadata.picture);

  if (!rawAvatarUrl) {
    return null;
  }

  const avatarUrl = rawAvatarUrl.slice(0, 500);
  return /^https:\/\/lh[0-9]\.googleusercontent\.com\//.test(avatarUrl)
    ? avatarUrl
    : null;
}

function getStringMetadata(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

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
      .select("id,avatar_url,status")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/login?erro=perfil", requestUrl));
    }

    if (profile.status !== "active") {
      await supabase.auth.signOut();
      return NextResponse.redirect(
        new URL("/login?erro=bloqueado", requestUrl)
      );
    }

    const avatarUrl = getGoogleAvatarUrl(user.user_metadata);

    if (avatarUrl && profile.avatar_url !== avatarUrl) {
      await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", user.id);
    }
  }

  return NextResponse.redirect(new URL(next, requestUrl));
}
