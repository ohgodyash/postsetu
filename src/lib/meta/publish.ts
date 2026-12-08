import { META_GRAPH_BASE_URL } from "./config";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PostTargetStatus, SocialPlatform } from "@/types/database";

interface MetaPublishErrorResponse {
  error?: {
    message?: string;
    code?: number;
  };
}

function formatMetaErrorMessage(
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
  accessToken: string
): Promise<void> {
  // Poll up to 5 times (1.5s apart) in case Meta is still processing the image
  for (let attempt = 0; attempt < 5; attempt++) {
    const url = new URL(`${META_GRAPH_BASE_URL}/${creationId}`);
    url.searchParams.set("fields", "status_code");
    url.searchParams.set("access_token", accessToken);

    const res = await fetch(url.toString(), { cache: "no-store" });
    const data = (await res.json()) as {
      status_code?: string;
      error?: { message?: string };
    };

    if (data.error) {
      throw new Error(data.error.message || "Failed checking Instagram media status.");
    }

    if (!data.status_code || data.status_code === "FINISHED") {
      return;
    }

    if (data.status_code === "ERROR" || data.status_code === "EXPIRED") {
      throw new Error(
        `Instagram could not process the image (status: ${data.status_code}).`
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
}

export async function publishToFacebookPage(params: {
  pageId: string;
  pageAccessToken: string;
  caption: string;
  imageUrl?: string | null;
}): Promise<{ externalPostId: string }> {
  if (params.imageUrl) {
    const data = await postMetaForm(`/${params.pageId}/photos`, {
      url: params.imageUrl,
      caption: params.caption,
      access_token: params.pageAccessToken,
    });
    const postId = String(data.post_id || data.id || "");
    return { externalPostId: postId };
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
  imageUrl?: string | null;
}): Promise<{ externalPostId: string }> {
  if (!params.imageUrl) {
    throw new Error(
      "Instagram requires an image for feed posts. Please attach a JPG, PNG, or WebP image."
    );
  }

  // Step 1: Create media container
  const container = await postMetaForm(`/${params.igUserId}/media`, {
    image_url: params.imageUrl,
    caption: params.caption,
    access_token: params.pageAccessToken,
  });

  const creationId = String(container.id || "");
  if (!creationId) {
    throw new Error("Instagram did not return a media container ID.");
  }

  // Step 2: Ensure container is ready, then publish
  await waitForInstagramContainerReady(creationId, params.pageAccessToken);

  const published = await postMetaForm(`/${params.igUserId}/media_publish`, {
    creation_id: creationId,
    access_token: params.pageAccessToken,
  });

  return { externalPostId: String(published.id || "") };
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
    .select("id, caption, media_urls")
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
    throw new Error(targetsError?.message || "No target accounts found for this post.");
  }

  const imageUrl =
    Array.isArray(post.media_urls) && post.media_urls.length > 0
      ? post.media_urls[0]
      : null;

  const results: TargetExecutionResult[] = [];

  for (const target of targets) {
    const account = Array.isArray(target.connected_accounts)
      ? target.connected_accounts[0]
      : target.connected_accounts;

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
      const { externalPostId } =
        platform === "instagram"
          ? await publishToInstagram({
              igUserId: account.external_account_id,
              pageAccessToken: account.access_token,
              caption: post.caption ?? "",
              imageUrl,
            })
          : await publishToFacebookPage({
              pageId: account.external_account_id,
              pageAccessToken: account.access_token,
              caption: post.caption ?? "",
              imageUrl,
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
