import Link from "next/link";
import { redirect } from "next/navigation";
import { PostComposer } from "@/components/post-composer";
import { RetryPostButton } from "@/components/retry-post-button";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateInIST, formatTimeInIST } from "@/lib/ist";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { ConnectedAccountPublic } from "@/types/database";

interface PostWithTargetsRow {
  id: string;
  caption: string;
  media_urls: string[];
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

export default async function ComposePage() {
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

  const [{ data: accounts }, { data: recentPosts }] = await Promise.all([
    supabase
      .from("connected_accounts")
      .select(
        "id, user_id, platform, external_account_id, parent_page_id, account_name, avatar_url, token_expires_at, created_at, updated_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("posts")
      .select(
        `
        id,
        caption,
        media_urls,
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
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const typedAccounts = (accounts ?? []) as ConnectedAccountPublic[];
  const typedPosts = (recentPosts ?? []) as PostWithTargetsRow[];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader userEmail={user.email} />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6">
        <div>
          <Link
            href="/dashboard"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Create &amp; Publish
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Write your post once and publish immediately to your connected
            Instagram and Facebook accounts.
          </p>
        </div>

        <PostComposer userId={user.id} accounts={typedAccounts} />

        {/* Recent Posts History */}
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">Recent Posts</CardTitle>
            <CardDescription>
              All timestamps shown in Indian Standard Time (IST).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {typedPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No posts published yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {typedPosts.map((post) => {
                  const created = new Date(post.created_at);
                  return (
                    <li key={post.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          {formatDateInIST(created)} · {formatTimeInIST(created)} IST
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
                            </span>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
