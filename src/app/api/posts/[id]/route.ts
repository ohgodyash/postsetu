import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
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

  let body: { caption?: string; scheduledAtIso?: string };
  try {
    body = (await request.json()) as {
      caption?: string;
      scheduledAtIso?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const updates: Record<string, string> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.caption === "string") {
    updates.caption = body.caption.trim();
  }

  if (body.scheduledAtIso) {
    const parsed = new Date(body.scheduledAtIso);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now() + 30 * 1000) {
      return NextResponse.json(
        { error: "Scheduled time must be at least 1 minute in the future (IST)." },
        { status: 400 }
      );
    }
    updates.scheduled_at = parsed.toISOString();
  }

  const { data, error } = await supabase
    .from("posts")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "scheduled")
    .select("id, caption, scheduled_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Only upcoming scheduled posts can be edited." },
      { status: 400 }
    );
  }

  return NextResponse.json({ post: data });
}

export async function DELETE(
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

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .in("status", ["scheduled", "draft", "failed"]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
