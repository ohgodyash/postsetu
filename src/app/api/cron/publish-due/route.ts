import { NextResponse } from "next/server";
import { executePostPublishing } from "@/lib/meta/publish";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function handlePublishDue(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim() ?? "";
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 500 }
    );
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data: duePosts, error: fetchError } = await admin
    .from("posts")
    .select("id")
    .eq("status", "scheduled")
    .lte("scheduled_at", nowIso)
    .order("scheduled_at", { ascending: true })
    .limit(10);

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  const results: Array<{
    postId: string;
    status: string;
    error?: string;
  }> = [];

  for (const row of duePosts ?? []) {
    // Atomically claim the post so overlapping cron runs cannot double-publish
    const { data: claimed } = await admin
      .from("posts")
      .update({ status: "publishing", updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "scheduled")
      .select("id")
      .maybeSingle();

    if (!claimed) {
      continue;
    }

    try {
      const outcome = await executePostPublishing(claimed.id);
      results.push({ postId: claimed.id, status: outcome.postStatus });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Execution failed.";
      await admin
        .from("posts")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", claimed.id);
      results.push({ postId: claimed.id, status: "failed", error: message });
    }
  }

  return NextResponse.json({
    checkedAt: nowIso,
    processed: results.length,
    results,
  });
}

export async function POST(request: Request) {
  return handlePublishDue(request);
}

export async function GET(request: Request) {
  return handlePublishDue(request);
}
