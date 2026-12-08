import Link from "next/link";
import { redirect } from "next/navigation";
import { DisconnectAccountButton } from "@/components/disconnect-account-button";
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
import { formatDateInIST } from "@/lib/ist";
import { isMetaConfigured } from "@/lib/meta/config";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { ConnectedAccountPublic } from "@/types/database";

export default async function AccountsPage(props: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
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

  const searchParams = await props.searchParams;
  const metaReady = isMetaConfigured();

  const { data: accounts, error: fetchError } = await supabase
    .from("connected_accounts")
    .select(
      "id, user_id, platform, external_account_id, parent_page_id, account_name, avatar_url, token_expires_at, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  const typedAccounts = (accounts ?? []) as ConnectedAccountPublic[];
  const nowMs = new Date().getTime();

  function getTokenHealth(expiresAt: string | null): {
    label: string;
    variant: "secondary" | "outline" | "destructive";
  } {
    if (!expiresAt) {
      return { label: "Healthy", variant: "secondary" };
    }
    const diffDays = (new Date(expiresAt).getTime() - nowMs) / (1000 * 60 * 60 * 24);
    if (diffDays <= 0) {
      return { label: "Expired — Reconnect", variant: "destructive" };
    }
    if (diffDays <= 7) {
      return { label: `Expiring in ${Math.ceil(diffDays)}d`, variant: "outline" };
    }
    return { label: "Healthy", variant: "secondary" };
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader userEmail={user.email} />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Connected Accounts
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Connect your Facebook Pages and Instagram Professional accounts via
              official Meta login.
            </p>
          </div>

          {metaReady ? (
            <a href="/api/meta/connect" className={buttonVariants({ size: "lg" })}>
              Connect Facebook &amp; Instagram
            </a>
          ) : (
            <Badge variant="outline" className="self-start px-3 py-1.5 text-xs">
              Meta keys needed in .env.local
            </Badge>
          )}
        </div>

        {!metaReady && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
            <strong>Meta Developer App setup needed:</strong> Add{" "}
            <code className="font-mono text-xs">META_APP_ID</code> and{" "}
            <code className="font-mono text-xs">META_APP_SECRET</code> to{" "}
            <code className="font-mono text-xs">.env.local</code> and restart{" "}
            <code className="font-mono text-xs">npm run dev</code> to enable
            connecting accounts.
          </div>
        )}

        {searchParams.connected && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-200"
          >
            Successfully connected {searchParams.connected} account(s) from Meta.
          </div>
        )}

        {(searchParams.error || fetchError) && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
          >
            {searchParams.error || fetchError?.message}
          </div>
        )}

        {/* Connected Accounts List */}
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">
              Your Linked Pages &amp; Profiles ({typedAccounts.length})
            </CardTitle>
            <CardDescription>
              Access tokens are stored securely on the server and are never
              exposed in your browser.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {typedAccounts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No social accounts connected yet. Click{" "}
                <strong className="text-foreground">
                  Connect Facebook &amp; Instagram
                </strong>{" "}
                above once your Meta App is configured.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {typedAccounts.map((account) => {
                  const health = getTokenHealth(account.token_expires_at);
                  return (
                  <li
                    key={account.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      {account.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={account.avatar_url}
                          alt={account.account_name}
                          className="h-10 w-10 rounded-full border border-border object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold uppercase">
                          {account.platform === "instagram" ? "IG" : "FB"}
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-foreground">
                            {account.account_name}
                          </span>
                          <Badge
                            variant={
                              account.platform === "instagram"
                                ? "secondary"
                                : "outline"
                            }
                            className="text-[11px] capitalize"
                          >
                            {account.platform === "instagram"
                              ? "Instagram"
                              : "Facebook Page"}
                          </Badge>
                          <Badge variant={health.variant} className="text-[11px]">
                            {health.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Connected on{" "}
                          {formatDateInIST(new Date(account.created_at))}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {metaReady && (
                        <a
                          href="/api/meta/connect"
                          className={buttonVariants({
                            variant: "ghost",
                            size: "sm",
                          })}
                        >
                          Reconnect
                        </a>
                      )}
                      <DisconnectAccountButton
                        accountId={account.id}
                        accountName={account.account_name}
                      />
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Beginner-Friendly Meta Requirement Guide */}
        <Card className="border-border/80 bg-muted/25">
          <CardHeader>
            <CardTitle className="text-base">
              Before You Connect: Quick Checklist
            </CardTitle>
            <CardDescription>
              Meta&apos;s official API requires two quick settings on your
              Instagram and Facebook accounts:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              1. <strong className="text-foreground">Instagram must be a Professional account</strong>{" "}
              (Business or Creator — personal Instagram accounts do not support
              API publishing).
            </p>
            <p>
              2. <strong className="text-foreground">Link your Instagram to a Facebook Page</strong>{" "}
              (in Instagram Settings → Account → Linked Accounts, or Meta
              Business Suite).
            </p>
            <p>
              3. When Meta asks for permissions during login, select{" "}
              <strong className="text-foreground">all</strong> Pages and
              Instagram accounts you want to publish to from PostSetu.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
