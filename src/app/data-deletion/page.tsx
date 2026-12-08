import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DataDeletionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            User Data Deletion Instructions
          </h1>
          <p className="text-sm text-muted-foreground">
            How to remove your Facebook, Instagram, and PostSetu data.
          </p>
        </div>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">
              Option 1: Disconnect a Facebook or Instagram Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              1. Log in to PostSetu and open{" "}
              <Link
                href="/dashboard/accounts"
                className="underline text-foreground"
              >
                Connected Accounts
              </Link>
              .
            </p>
            <p>
              2. Click <strong>Disconnect</strong> next to the account you want
              to remove. Its OAuth token is deleted immediately from our
              database.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">
              Option 2: Permanently Delete Your Entire PostSetu Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              1. Log in to PostSetu and open{" "}
              <Link
                href="/dashboard/settings"
                className="underline text-foreground"
              >
                Settings
              </Link>
              .
            </p>
            <p>
              2. Scroll to <strong>Danger Zone — Delete Account</strong>, type{" "}
              <code className="font-mono">DELETE</code>, and click{" "}
              <strong>Permanently Delete Account</strong>.
            </p>
            <p>
              This permanently removes your login, all connected Meta tokens, all
              posts, and all uploaded media files.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
