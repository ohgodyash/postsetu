import test from "node:test";
import assert from "node:assert/strict";
import {
  formatMetaErrorMessage,
  publishToFacebookPage,
  publishToInstagram,
} from "./publish.ts";

test("formatMetaErrorMessage translates expired token (190) and permission errors (200)", () => {
  const expired = formatMetaErrorMessage("Error validating access token", 190, 400);
  assert.match(expired, /expired or was revoked/i);

  const perm = formatMetaErrorMessage("Permissions error", 200, 403);
  assert.match(perm, /does not have permission/i);
});

test("publishToFacebookPage posts photo when imageUrl is provided (mocked fetch)", async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedBody = "";

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedBody = String(init?.body ?? "");
    return new Response(JSON.stringify({ post_id: "fb_post_999" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  try {
    const res = await publishToFacebookPage({
      pageId: "12345",
      pageAccessToken: "tok",
      caption: "Namaste India",
      mediaUrl: "https://example.supabase.co/storage/v1/object/public/post-media/u/a.jpg",
      mediaType: "image",
    });
    assert.equal(res.externalPostId, "fb_post_999");
    assert.match(capturedUrl, /\/12345\/photos$/);
    assert.match(capturedBody, /caption=Namaste\+India/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("publishToInstagram creates Reel container, checks readiness, and publishes (mocked fetch)", async () => {
  const originalFetch = globalThis.fetch;
  const calls: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);

    if (url.endsWith("/ig_1/media")) {
      return new Response(JSON.stringify({ id: "container_1" }), { status: 200 });
    }
    if (url.includes("/container_1")) {
      return new Response(JSON.stringify({ status_code: "FINISHED" }), { status: 200 });
    }
    if (url.endsWith("/ig_1/media_publish")) {
      return new Response(JSON.stringify({ id: "ig_post_777" }), { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  }) as typeof fetch;

  try {
    const res = await publishToInstagram({
      igUserId: "ig_1",
      pageAccessToken: "tok",
      caption: "Reel test",
      mediaUrl: "https://example.supabase.co/storage/v1/object/public/post-media/u/v.mp4",
      mediaType: "video",
    });
    assert.equal(res.externalPostId, "ig_post_777");
    assert.equal(calls.length, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
