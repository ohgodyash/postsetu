import Link from "next/link";
import { redirect } from "next/navigation";
import { IstClock } from "@/components/ist-clock";
import { RetryPostButton } from "@/components/retry-post-button";
import { ScheduledPostActions } from "@/components/scheduled-post-actions";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTimeInIST } from "@/lib/ist";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

interface QueuePostRow {
  id: string;
  caption: string;
  media_urls: string[];
  scheduled_at: string | null;
  status: string;
  created_at: string;
  post_targets: Array<{
    id: string;
    status: string;
    error_message: string | null;
    connected_accounts:
      | { account_name: string; platform: string }
      | Array<{ account_name: string; platform: string }>
      | null;
  }>;
}

export default async function ScheduleQueuePage() {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: posts } = await supabase
    .from("posts")
    .select(
      `
      id,
      caption,
      media_urls,
      scheduled_at,
      status,
      created_at,
      post_targets (
        id,
        status,
        error_message,
        connected_accounts (
          account_name,
          platform
        )
      )
    `
    )
    .order("scheduled_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(30);

  const allPosts = (posts ?? []) as QueuePostRow[];
  const upcoming = allPosts.filter((p) => p.status === "scheduled");
  const history = allPosts.filter((p) => p.status !== "scheduled");

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader userEmail={user.email} />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Scheduled Queue (IST)
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage upcoming posts scheduled in Indian Standard Time and review
              past publishing results.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <IstClock />
            <Link href="/dashboard/compose" className={buttonVariants()}>
              + Schedule Post
            </Link>
          </div>
        </div>

        {/* Upcoming Scheduled Posts */}
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">
              Upcoming Scheduled Posts ({upcoming.length})
            </CardTitle>
            <CardDescription>
              Automatically published by Supabase Cron when their IST time
              arrives.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No upcoming posts scheduled.{" "}
                <Link
                  href="/dashboard/compose"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Schedule one now
                </Link>
                .
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {upcoming.map((post) => (
                  <li key={post.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">
                            {post.scheduled_at
                              ? formatDateTimeInIST(new Date(post.scheduled_at))
                              : "Scheduled"}
                          </Badge>
                          {post.post_targets.map((target) => {
                            const acc = Array.isArray(target.connected_accounts)
                              ? target.connected_accounts[0]
                              : target.connected_accounts;
                            return (
                              <Badge
                                key={target.id}
                                variant="outline"
                                className="text-[11px]"
                              >
                                {acc?.account_name ?? "Account"}
                              </Badge>
                            );
                          })}
                        </div>
                        <p className="text-sm text-foreground whitespace-pre-wrap">
                          {post.caption || "(Image post without caption)"}
                        </p>
                      </div>

                      {post.scheduled_at && (
                        <ScheduledPostActions
                          postId={post.id}
                          initialCaption={post.caption}
                          initialScheduledAt={post.scheduled_at}
                        />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Publishing History */}
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">
              Publishing History ({history.length})
            </CardTitle>
            <CardDescription>
              Completed or failed posts with per-account status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No completed posts yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {history.map((post) => (
                  <li
                    key={post.id}
                    className="space-y-2 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDateTimeInIST(
                          new Date(post.scheduled_at || post.created_at)
                        )}
                      </span>
                      <div className="flex items-center gap-2">
                        {post.post_targets.some(
                          (t) => t.status === "failed"
                        ) && <RetryPostButton postId={post.id} />}
                        <Badge
                          variant={
                            post.status === "published"
                              ? "secondary"
                              : post.status === "failed"
                                ? "destructive"
                                : "outline"
                          }
                          className="capitalize"
                        >
                          {post.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-foreground line-clamp-2">
                      {post.caption || "(Image post without caption)"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {post.post_targets.map((target) => {
                        const acc = Array.isArray(target.connected_accounts)
                          ? target.connected_accounts[0]
                          : target.connected_accounts;
                        return (
                          <span
                            key={target.id}
                            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground"
                          >
                            <span>{acc?.account_name ?? "Account"}</span>
                            <span className="font-medium capitalize text-foreground">
                              ({target.status})
                            </span>
                            {target.error_message && (
                              <span className="text-destructive">
                                — {target.error_message}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
