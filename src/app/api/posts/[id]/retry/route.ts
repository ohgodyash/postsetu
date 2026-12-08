import { NextResponse } from "next/server";
import { executePostPublishing } from "@/lib/meta/publish";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Safely retries only failed/pending targets for a post owned by the signed-in user.
 * Already-published targets are skipped inside executePostPublishing() to prevent duplicates.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 500 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("id, status, post_targets ( id, status )")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (postError || !post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  if (post.status === "publishing") {
    return NextResponse.json(
      { error: "This post is currently publishing. Please wait a moment." },
      { status: 409 }
    );
  }

  const targets = Array.isArray(post.post_targets) ? post.post_targets : [];
  const hasRetryableTarget = targets.some(
    (t) => t.status === "failed" || t.status === "pending"
  );

  if (!hasRetryableTarget) {
    return NextResponse.json(
      { error: "All targets for this post are already published." },
      { status: 400 }
    );
  }

  try {
    const result = await executePostPublishing(post.id);
    return NextResponse.json({
      postId: post.id,
      status: result.postStatus,
      targets: result.targets,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Retry failed unexpectedly.",
      },
      { status: 500 }
    );
  }
}
