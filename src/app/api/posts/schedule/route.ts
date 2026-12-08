import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { isValidUserMediaUrl } from "@/lib/validation";

interface ScheduleRequestBody {
  caption?: string;
  imageUrl?: string | null;
  mediaUrl?: string | null;
  mediaType?: "image" | "video";
  accountIds?: string[];
  scheduledAtIso?: string;
}

export async function POST(request: Request) {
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

  let body: ScheduleRequestBody;
  try {
    body = (await request.json()) as ScheduleRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const caption = (body.caption ?? "").trim();
  const mediaUrl = (body.mediaUrl ?? body.imageUrl)?.trim() || null;
  const mediaType = mediaUrl
    ? body.mediaType === "video"
      ? "video"
      : "image"
    : "text";
  const accountIds = Array.isArray(body.accountIds)
    ? [...new Set(body.accountIds.filter(Boolean))]
    : [];

  if (accountIds.length === 0) {
    return NextResponse.json(
      { error: "Please select at least one connected account." },
      { status: 400 }
    );
  }

  if (!caption && !mediaUrl) {
    return NextResponse.json(
      { error: "Please write a caption or attach an image/video." },
      { status: 400 }
    );
  }

  if (mediaUrl && !isValidUserMediaUrl(mediaUrl, user.id)) {
    return NextResponse.json(
      { error: "Invalid media URL. Please upload your media through PostSetu." },
      { status: 400 }
    );
  }

  const scheduledDate = body.scheduledAtIso
    ? new Date(body.scheduledAtIso)
    : null;
  if (!scheduledDate || Number.isNaN(scheduledDate.getTime())) {
    return NextResponse.json(
      { error: "Please choose a valid scheduled date and time in IST." },
      { status: 400 }
    );
  }

  if (scheduledDate.getTime() <= Date.now() + 30 * 1000) {
    return NextResponse.json(
      { error: "Scheduled time must be at least 1 minute in the future (IST)." },
      { status: 400 }
    );
  }

  const { data: selectedAccounts, error: accountsError } = await supabase
    .from("connected_accounts")
    .select("id, platform")
    .eq("user_id", user.id)
    .in("id", accountIds);

  if (accountsError) {
    return NextResponse.json(
      { error: accountsError.message },
      { status: 400 }
    );
  }

  if (!selectedAccounts || selectedAccounts.length !== accountIds.length) {
    return NextResponse.json(
      { error: "One or more selected accounts are invalid." },
      { status: 400 }
    );
  }

  const includesInstagram = selectedAccounts.some(
    (a) => a.platform === "instagram"
  );
  if (includesInstagram && !mediaUrl) {
    return NextResponse.json(
      {
        error:
          "Instagram requires an image or video. Please upload a supported file.",
      },
      { status: 400 }
    );
  }

  const { data: post, error: postError } = await supabase
    .from("posts")
    .insert({
      user_id: user.id,
      caption,
      media_urls: mediaUrl ? [mediaUrl] : [],
      media_type: mediaType,
      scheduled_at: scheduledDate.toISOString(),
      status: "scheduled",
    })
    .select("id, scheduled_at, status")
    .single();

  if (postError || !post) {
    return NextResponse.json(
      { error: postError?.message || "Could not schedule post." },
      { status: 400 }
    );
  }

  const targetRows = accountIds.map((accountId) => ({
    post_id: post.id,
    connected_account_id: accountId,
    status: "pending",
  }));

  const { error: targetsError } = await supabase
    .from("post_targets")
    .insert(targetRows);

  if (targetsError) {
    return NextResponse.json(
      { error: targetsError.message },
      { status: 400 }
    );
  }

  return NextResponse.json({
    postId: post.id,
    scheduledAt: post.scheduled_at,
    status: post.status,
  });
}
