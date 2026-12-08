import { decryptToken } from "../crypto.ts";
import { META_GRAPH_BASE_URL } from "./config.ts";
import { createAdminClient } from "../supabase/admin.ts";
import type { PostTargetStatus, SocialPlatform } from "../../types/database.ts";

interface MetaPublishErrorResponse {
  error?: {
    message?: string;
    code?: number;
  };
}

export function formatMetaErrorMessage(
  rawMessage: string | undefined,
  code: number | undefined,
  status: number
): string {
  if (code === 190) {
    return "Your Meta connection expired or was revoked. Please go to Connected Accounts and reconnect Facebook & Instagram.";
  }
  if (code === 10 || code === 200) {
    return "PostSetu does not have permission to publish to this account. Please reconnect in Connected Accounts and approve all permissions.";
  }
  return rawMessage || `Meta API error (${status}).`;
}

async function postMetaForm(
  endpoint: string,
  params: Record<string, string>
): Promise<Record<string, unknown>> {
  const body = new URLSearchParams(params);
  const response = await fetch(`${META_GRAPH_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });

  const data = (await response.json()) as Record<string, unknown> &
    MetaPublishErrorResponse;

  if (!response.ok || data.error) {
    throw new Error(
      formatMetaErrorMessage(data.error?.message, data.error?.code, response.status)
    );
  }

  return data;
}

async function waitForInstagramContainerReady(
  creationId: string,
  accessToken: string,
  maxAttempts = 6
): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const url = new URL(`${META_GRAPH_BASE_URL}/${creationId}`);
    url.searchParams.set("fields", "status_code");
    url.searchParams.set("access_token", accessToken);

    const res = await fetch(url.toString(), { cache: "no-store" });
    const data = (await res.json()) as {
      status_code?: string;
      error?: { message?: string; code?: number };
    };

    if (data.error) {
      throw new Error(
        formatMetaErrorMessage(data.error.message, data.error.code, res.status)
      );
    }

    if (!data.status_code || data.status_code === "FINISHED") {
      return;
    }

    if (data.status_code === "ERROR" || data.status_code === "EXPIRED") {
      throw new Error(
        `Instagram could not process the media (status: ${data.status_code}).`
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error(
    "Instagram is still processing your video. Please wait a moment and click Retry Failed."
  );
}

export async function publishToFacebookPage(params: {
  pageId: string;
  pageAccessToken: string;
  caption: string;
  mediaUrl?: string | null;
  mediaType?: "text" | "image" | "video";
}): Promise<{ externalPostId: string }> {
  if (params.mediaUrl && params.mediaType === "video") {
    const data = await postMetaForm(`/${params.pageId}/videos`, {
      file_url: params.mediaUrl,
      description: params.caption,
      access_token: params.pageAccessToken,
    });
    return { externalPostId: String(data.id || "") };
  }

  if (params.mediaUrl) {
    const data = await postMetaForm(`/${params.pageId}/photos`, {
      url: params.mediaUrl,
      caption: params.caption,
      access_token: params.pageAccessToken,
    });
    return { externalPostId: String(data.post_id || data.id || "") };
  }

  const data = await postMetaForm(`/${params.pageId}/feed`, {
    message: params.caption,
    access_token: params.pageAccessToken,
  });
  return { externalPostId: String(data.id || "") };
}

export async function publishToInstagram(params: {
  igUserId: string;
  pageAccessToken: string;
  caption: string;
  mediaUrl?: string | null;
  mediaType?: "text" | "image" | "video";
}): Promise<{ externalPostId: string }> {
  if (!params.mediaUrl) {
    throw new Error(
      "Instagram requires an image or video. Please attach a supported file."
    );
  }

  const isVideo = params.mediaType === "video";

  // Step 1: Create media container (Image or Reel)
  const container = await postMetaForm(
    `/${params.igUserId}/media`,
    isVideo
      ? {
          media_type: "REELS",
          video_url: params.mediaUrl,
          caption: params.caption,
          access_token: params.pageAccessToken,
        }
      : {
          image_url: params.mediaUrl,
          caption: params.caption,
          access_token: params.pageAccessToken,
        }
  );

  const creationId = String(container.id || "");
  if (!creationId) {
    throw new Error("Instagram did not return a media container ID.");
  }

  // Step 2: Wait for media processing, then publish
  await waitForInstagramContainerReady(
    creationId,
    params.pageAccessToken,
    isVideo ? 12 : 5
  );

  const published = await postMetaForm(`/${params.igUserId}/media_publish`, {
    creation_id: creationId,
    access_token: params.pageAccessToken,
  });

  const externalPostId = String(published.id || "");
  if (!externalPostId) {
    throw new Error("Instagram did not confirm the published post ID.");
  }

  return { externalPostId };
}

export interface TargetExecutionResult {
  targetId: string;
  accountId: string;
  accountName: string;
  platform: SocialPlatform;
  status: PostTargetStatus;
  externalPostId: string | null;
  errorMessage: string | null;
}

export async function executePostPublishing(postId: string): Promise<{
  postStatus: "published" | "failed";
  targets: TargetExecutionResult[];
}> {
  const admin = createAdminClient();

  const { data: post, error: postError } = await admin
    .from("posts")
    .select("id, caption, media_urls, media_type")
    .eq("id", postId)
    .single();

  if (postError || !post) {
    throw new Error(postError?.message || "Post not found.");
  }

  await admin
    .from("posts")
    .update({ status: "publishing", updated_at: new Date().toISOString() })
    .eq("id", postId);

  const { data: targets, error: targetsError } = await admin
    .from("post_targets")
    .select(
      `
      id,
      status,
      external_post_id,
      connected_account_id,
      connected_accounts (
        id,
        platform,
        external_account_id,
        account_name,
        access_token
      )
    `
    )
    .eq("post_id", postId);

  if (targetsError || !targets || targets.length === 0) {
    await admin
      .from("posts")
      .update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("id", postId);
    throw new Error(
      targetsError?.message || "No target accounts found for this post."
    );
  }

  const mediaUrl =
    Array.isArray(post.media_urls) && post.media_urls.length > 0
      ? post.media_urls[0]
      : null;
  const mediaType = (post.media_type ?? (mediaUrl ? "image" : "text")) as
    | "text"
    | "image"
    | "video";

  const results: TargetExecutionResult[] = [];

  for (const target of targets) {
    const account = Array.isArray(target.connected_accounts)
      ? target.connected_accounts[0]
      : target.connected_accounts;

    // Duplicate prevention: never re-publish targets that already succeeded
    if (target.status === "published") {
      results.push({
        targetId: target.id,
        accountId: target.connected_account_id,
        accountName: account?.account_name ?? "Account",
        platform: (account?.platform as SocialPlatform) ?? "facebook",
        status: "published",
        externalPostId: target.external_post_id ?? null,
        errorMessage: null,
      });
      continue;
    }

    if (!account) {
      await admin
        .from("post_targets")
        .update({
          status: "failed",
          error_message: "Connected account no longer exists.",
        })
        .eq("id", target.id);

      results.push({
        targetId: target.id,
        accountId: target.connected_account_id,
        accountName: "Unknown account",
        platform: "facebook",
        status: "failed",
        externalPostId: null,
        errorMessage: "Connected account no longer exists.",
      });
      continue;
    }

    const platform = account.platform as SocialPlatform;

    try {
      const plainToken = decryptToken(account.access_token);

      const { externalPostId } =
        platform === "instagram"
          ? await publishToInstagram({
              igUserId: account.external_account_id,
              pageAccessToken: plainToken,
              caption: post.caption ?? "",
              mediaUrl,
              mediaType,
            })
          : await publishToFacebookPage({
              pageId: account.external_account_id,
              pageAccessToken: plainToken,
              caption: post.caption ?? "",
              mediaUrl,
              mediaType,
            });

      const nowIso = new Date().toISOString();
      await admin
        .from("post_targets")
        .update({
          status: "published",
          external_post_id: externalPostId,
          error_message: null,
          published_at: nowIso,
        })
        .eq("id", target.id);

      results.push({
        targetId: target.id,
        accountId: account.id,
        accountName: account.account_name,
        platform,
        status: "published",
        externalPostId,
        errorMessage: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Publishing failed.";

      await admin
        .from("post_targets")
        .update({
          status: "failed",
          error_message: message,
        })
        .eq("id", target.id);

      results.push({
        targetId: target.id,
        accountId: account.id,
        accountName: account.account_name,
        platform,
        status: "failed",
        externalPostId: null,
        errorMessage: message,
      });
    }
  }

  const anySucceeded = results.some((r) => r.status === "published");
  const postStatus = anySucceeded ? "published" : "failed";

  await admin
    .from("posts")
    .update({ status: postStatus, updated_at: new Date().toISOString() })
    .eq("id", postId);

  return { postStatus, targets: results };
}
