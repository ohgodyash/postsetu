import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { IstClock } from "@/components/ist-clock";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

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
              Logged in as <span className="font-medium text-foreground">{user.email}</span>
            </p>
          </div>

          <IstClock />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-border/80">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Connected Accounts</CardTitle>
                <Badge variant="outline">Phase 4</Badge>
              </div>
              <CardDescription>
                Facebook Pages &amp; Instagram Professional accounts
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Official Meta account connection will be added in Phase 4 after
              database tables are created in Phase 3.
            </CardContent>
          </Card>

          <Card className="border-border/80">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Create &amp; Publish</CardTitle>
                <Badge variant="outline">Phase 5</Badge>
              </div>
              <CardDescription>
                Write once and publish across selected accounts
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              The post composer and instant publishing will be unlocked in
              Phase 5.
            </CardContent>
          </Card>

          <Card className="border-border/80">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Scheduled Queue (IST)</CardTitle>
                <Badge variant="outline">Phase 6</Badge>
              </div>
              <CardDescription>
                Automatic future publishing in Indian Standard Time
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              IST scheduling and automatic Supabase Cron publishing will be
              added in Phase 6.
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
