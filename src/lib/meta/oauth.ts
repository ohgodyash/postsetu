import {
  META_GRAPH_BASE_URL,
  META_OAUTH_BASE_URL,
  META_OAUTH_SCOPES,
  getMetaEnv,
} from "./config";
import type { SocialPlatform } from "@/types/database";

export interface DiscoveredMetaAccount {
  platform: SocialPlatform;
  external_account_id: string;
  parent_page_id: string | null;
  account_name: string;
  avatar_url: string | null;
  access_token: string;
}

interface MetaTokenResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
}

interface MetaGraphPage {
  id: string;
  name: string;
  access_token?: string;
  picture?: {
    data?: {
      url?: string;
    };
  };
  instagram_business_account?: {
    id: string;
    username?: string;
    name?: string;
    profile_picture_url?: string;
  };
}

export function buildMetaOAuthUrl(params: {
  redirectUri: string;
  state: string;
}): string {
  const { appId } = getMetaEnv();
  const url = new URL(META_OAUTH_BASE_URL);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("state", params.state);
  url.searchParams.set("scope", META_OAUTH_SCOPES.join(","));
  url.searchParams.set("response_type", "code");
  return url.toString();
}

async function fetchMetaJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const data = (await response.json()) as T & {
    error?: { message?: string };
  };

  if (!response.ok || data.error) {
    throw new Error(
      data.error?.message || `Meta API request failed (${response.status}).`
    );
  }

  return data;
}

export async function exchangeCodeForLongLivedToken(
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; expiresAt: string | null }> {
  const { appId, appSecret } = getMetaEnv();

  const tokenUrl = new URL(`${META_GRAPH_BASE_URL}/oauth/access_token`);
  tokenUrl.searchParams.set("client_id", appId);
  tokenUrl.searchParams.set("client_secret", appSecret);
  tokenUrl.searchParams.set("redirect_uri", redirectUri);
  tokenUrl.searchParams.set("code", code);

  const shortLived = await fetchMetaJson<MetaTokenResponse>(
    tokenUrl.toString()
  );

  // Exchange short-lived user token for a long-lived (~60 day) user token
  const longUrl = new URL(`${META_GRAPH_BASE_URL}/oauth/access_token`);
  longUrl.searchParams.set("grant_type", "fb_exchange_token");
  longUrl.searchParams.set("client_id", appId);
  longUrl.searchParams.set("client_secret", appSecret);
  longUrl.searchParams.set("fb_exchange_token", shortLived.access_token);

  const longLived = await fetchMetaJson<MetaTokenResponse>(longUrl.toString());

  const expiresAt = longLived.expires_in
    ? new Date(Date.now() + longLived.expires_in * 1000).toISOString()
    : null;

  return {
    accessToken: longLived.access_token,
    expiresAt,
  };
}

export async function fetchManagedPagesAndInstagram(
  userAccessToken: string
): Promise<DiscoveredMetaAccount[]> {
  const pagesUrl = new URL(`${META_GRAPH_BASE_URL}/me/accounts`);
  pagesUrl.searchParams.set(
    "fields",
    "id,name,access_token,picture{url},instagram_business_account{id,username,name,profile_picture_url}"
  );
  pagesUrl.searchParams.set("access_token", userAccessToken);

  const result = await fetchMetaJson<{ data?: MetaGraphPage[] }>(
    pagesUrl.toString()
  );
  const pages = result.data ?? [];

  const discovered: DiscoveredMetaAccount[] = [];

  for (const page of pages) {
    const pageToken = page.access_token || userAccessToken;

    discovered.push({
      platform: "facebook",
      external_account_id: page.id,
      parent_page_id: null,
      account_name: page.name,
      avatar_url: page.picture?.data?.url ?? null,
      access_token: pageToken,
    });

    if (page.instagram_business_account?.id) {
      const ig = page.instagram_business_account;
      discovered.push({
        platform: "instagram",
        external_account_id: ig.id,
        parent_page_id: page.id,
        account_name: ig.username ? `@${ig.username}` : ig.name || "Instagram",
        avatar_url: ig.profile_picture_url ?? null,
        access_token: pageToken,
      });
    }
  }

  return discovered;
}
