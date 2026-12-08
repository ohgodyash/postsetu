import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <div className="space-y-2">
          <Badge variant="outline">Draft — Review Before Commercial Launch</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground">
            Last updated: 8 December 2026
          </p>
        </div>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">1. Information We Collect</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              PostSetu collects only the minimum information required to provide
              social media publishing and scheduling:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Your email address for authentication (via Supabase Auth).</li>
              <li>
                Your connected Facebook Page and Instagram Professional account
                IDs, names, profile images, and OAuth access tokens (encrypted
                on our server).
              </li>
              <li>
                Captions, images/videos you upload, and scheduled IST timestamps.
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">2. How We Use Your Data</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              We use your data solely to publish and schedule posts to the
              Facebook Pages and Instagram accounts you explicitly select. We do
              not sell your data, run ads, or train AI models on your content.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base">3. Data Deletion &amp; Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              You can disconnect any social account at any time or permanently
              delete your entire PostSetu account from Settings. See our{" "}
              <Link href="/data-deletion" className="underline text-foreground">
                Data Deletion Instructions
              </Link>{" "}
              or contact{" "}
              <span className="font-medium text-foreground">
                support@postsetu.in
              </span>
              .
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
