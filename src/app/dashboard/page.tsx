import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { IstClock } from "@/components/ist-clock";
import { MediaUploadTest } from "@/components/media-upload-test";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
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

  // Check if Phase 3 database tables have been created in Supabase
  const [accountsResult, postsResult, scheduledResult] = await Promise.all([
    supabase
      .from("connected_accounts")
      .select("id", { count: "exact", head: true }),
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("status", "scheduled"),
  ]);

  const dbReady = !accountsResult.error && !postsResult.error;
  const connectedCount = accountsResult.count ?? 0;
  const postsCount = postsResult.count ?? 0;
  const scheduledCount = scheduledResult.count ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader userEmail={user.email} />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="secondary" className="mb-2 rounded-full">
              Signed in
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Your PostSetu Workspace
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Logged in as{" "}
              <span className="font-medium text-foreground">{user.email}</span>
            </p>
          </div>

          <IstClock />
        </div>

        {!dbReady && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
            <strong>Database migration needed (Phase 3):</strong> Run{" "}
            <code className="font-mono text-xs">
              supabase/migrations/0001_initial_schema.sql
            </code>{" "}
            in your Supabase Dashboard → <strong>SQL Editor</strong>, then refresh
            this page.
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-border/80 flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Connected Accounts</CardTitle>
                <Badge variant={dbReady ? "secondary" : "outline"}>
                  {dbReady ? `${connectedCount} linked` : "Phase 4"}
                </Badge>
              </div>
              <CardDescription>
                Facebook Pages &amp; Instagram Professional accounts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Link or manage your Facebook Pages and Instagram accounts.</p>
              <Link
                href="/dashboard/accounts"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Manage Accounts →
              </Link>
            </CardContent>
          </Card>

          <Card className="border-border/80 flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Create &amp; Publish</CardTitle>
                <Badge variant={dbReady ? "secondary" : "outline"}>
                  {dbReady ? `${postsCount} posts` : "Phase 5"}
                </Badge>
              </div>
              <CardDescription>
                Write once and publish across selected accounts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Compose a caption, attach an image, and publish now.</p>
              <Link
                href="/dashboard/compose"
                className={buttonVariants({ size: "sm" })}
              >
                Create Post →
              </Link>
            </CardContent>
          </Card>

          <Card className="border-border/80 flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Scheduled Queue (IST)</CardTitle>
                <Badge variant={dbReady ? "secondary" : "outline"}>
                  {dbReady ? `${scheduledCount} upcoming` : "Phase 6"}
                </Badge>
              </div>
              <CardDescription>
                Automatic future publishing in Indian Standard Time
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>View, edit, or cancel scheduled posts before they publish.</p>
              <Link
                href="/dashboard/schedule"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                View Schedule →
              </Link>
            </CardContent>
          </Card>
        </div>

        <MediaUploadTest userId={user.id} />
      </main>
    </div>
  );
}
