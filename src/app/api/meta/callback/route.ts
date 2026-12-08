import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { encryptToken } from "@/lib/crypto";
import { getAppOrigin, isMetaConfigured } from "@/lib/meta/config";
import {
  exchangeCodeForLongLivedToken,
  fetchManagedPagesAndInstagram,
} from "@/lib/meta/oauth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { META_OAUTH_STATE_COOKIE } from "../connect/route";

function redirectWithMessage(
  appOrigin: string,
  params: Record<string, string>
) {
  const url = new URL(`${appOrigin}/dashboard/accounts`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = NextResponse.redirect(url.toString());
  response.cookies.delete(META_OAUTH_STATE_COOKIE);
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const appOrigin = getAppOrigin(url.origin);

  if (!isSupabaseConfigured() || !isMetaConfigured()) {
    return redirectWithMessage(appOrigin, {
      error: "Supabase or Meta configuration is incomplete.",
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${appOrigin}/login`);
  }

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    const reason =
      url.searchParams.get("error_description") ||
      "Meta authorization was cancelled.";
    return redirectWithMessage(appOrigin, { error: reason });
  }

  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(META_OAUTH_STATE_COOKIE)?.value;

  if (!code || !returnedState || !expectedState || returnedState !== expectedState) {
    return redirectWithMessage(appOrigin, {
      error: "Security check failed (invalid OAuth state). Please try connecting again.",
    });
  }

  try {
    const redirectUri = `${appOrigin}/api/meta/callback`;
    const { accessToken, expiresAt } = await exchangeCodeForLongLivedToken(
      code,
      redirectUri
    );

    const accounts = await fetchManagedPagesAndInstagram(accessToken);
    if (accounts.length === 0) {
      return redirectWithMessage(appOrigin, {
        error:
          "No Facebook Pages were found on your account. Make sure you own or manage at least one Facebook Page and granted permission.",
      });
    }

    const admin = createAdminClient();
    const nowIso = new Date().toISOString();

    const rows = accounts.map((acc) => ({
      user_id: user.id,
      platform: acc.platform,
      external_account_id: acc.external_account_id,
      parent_page_id: acc.parent_page_id,
      account_name: acc.account_name,
      avatar_url: acc.avatar_url,
      access_token: encryptToken(acc.access_token),
      token_expires_at: expiresAt,
      updated_at: nowIso,
    }));

    const { error: upsertError } = await admin
      .from("connected_accounts")
      .upsert(rows, {
        onConflict: "user_id,platform,external_account_id",
      });

    if (upsertError) {
      return redirectWithMessage(appOrigin, {
        error: `Could not save connected accounts: ${upsertError.message}`,
      });
    }

    return redirectWithMessage(appOrigin, {
      connected: String(rows.length),
    });
  } catch (err) {
    return redirectWithMessage(appOrigin, {
      error:
        err instanceof Error
          ? err.message
          : "Something went wrong while connecting your Meta accounts.",
    });
  }
}
