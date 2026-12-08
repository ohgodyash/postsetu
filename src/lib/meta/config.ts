export const META_GRAPH_VERSION = "v21.0";
export const META_GRAPH_BASE_URL = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
export const META_OAUTH_BASE_URL = `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`;

export const META_OAUTH_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
] as const;

export function getMetaEnv() {
  const appId = process.env.META_APP_ID?.trim() ?? "";
  const appSecret = process.env.META_APP_SECRET?.trim() ?? "";
  return { appId, appSecret };
}

export function isMetaConfigured(): boolean {
  const { appId, appSecret } = getMetaEnv();
  return Boolean(appId && appSecret);
}

export function getAppOrigin(fallbackOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && configured.startsWith("http")) {
    try {
      return new URL(configured).origin;
    } catch {
      // fall through
    }
  }
  return fallbackOrigin ?? "http://localhost:3000";
}
