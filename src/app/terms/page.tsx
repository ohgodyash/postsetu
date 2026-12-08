import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <div className="space-y-2">
          <Badge variant="outline">Draft — Review Before Commercial Launch</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm text-muted-foreground">
            Last updated: 8 December 2026
          </p>
        </div>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">1. Using PostSetu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              PostSetu provides tools to connect your own Facebook Pages and
              Instagram Professional accounts, compose posts, and publish or
              schedule them via official Meta APIs. You are responsible for all
              content published through your connected accounts and for complying
              with Meta&apos;s Platform Terms and Community Standards.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">2. Service Availability</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              PostSetu is provided on an &ldquo;as-is&rdquo; basis. Publishing
              depends on Meta Graph API availability and valid account
              permissions.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
