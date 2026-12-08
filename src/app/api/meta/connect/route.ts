import { NextResponse } from "next/server";
import { getAppOrigin, isMetaConfigured } from "@/lib/meta/config";
import { buildMetaOAuthUrl } from "@/lib/meta/oauth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const META_OAUTH_STATE_COOKIE = "postsetu_meta_oauth_state";

export async function GET(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const appOrigin = getAppOrigin(requestOrigin);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${appOrigin}/login`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${appOrigin}/login`);
  }

  if (!isMetaConfigured()) {
    return NextResponse.redirect(
      `${appOrigin}/dashboard/accounts?error=${encodeURIComponent(
        "Meta App ID and App Secret are not configured yet in .env.local."
      )}`
    );
  }

  const state = crypto.randomUUID();
  const redirectUri = `${appOrigin}/api/meta/callback`;
  const oauthUrl = buildMetaOAuthUrl({ redirectUri, state });

  const response = NextResponse.redirect(oauthUrl);
  response.cookies.set(META_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    maxAge: 60 * 10, // 10 minutes
    path: "/",
  });

  return response;
}
