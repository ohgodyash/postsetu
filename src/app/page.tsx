import { Suspense } from "react";
import Link from "next/link";
import { IstClock } from "@/components/ist-clock";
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
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const CORE_FEATURES = [
  {
    step: "01",
    title: "Connect Your Accounts",
    description:
      "Link your Facebook Pages and Instagram Professional accounts securely using official Meta login.",
    badge: "Meta Official API",
  },
  {
    step: "02",
    title: "Create Once, Publish Everywhere",
    description:
      "Write your caption and attach your image once, then publish across your selected accounts in a single click.",
    badge: "Cross-Post",
  },
  {
    step: "03",
    title: "Schedule in IST",
    description:
      "Pick any future date and time in Indian Standard Time (IST). PostSetu publishes it automatically when the time arrives.",
    badge: "Auto-Publish",
  },
] as const;

async function getCurrentUserEmail(): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.email ?? null;
}

async function AuthSiteHeader() {
  const userEmail = await getCurrentUserEmail();
  return <SiteHeader userEmail={userEmail} />;
}

async function HeroActions() {
  const userEmail = await getCurrentUserEmail();
  if (userEmail) {
    return (
      <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
        Open Dashboard
      </Link>
    );
  }
  return (
    <>
      <Link href="/signup" className={buttonVariants({ size: "lg" })}>
        Get Started Free
      </Link>
      <Link
        href="/login"
        className={buttonVariants({ size: "lg", variant: "outline" })}
      >
        Log In
      </Link>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Suspense fallback={<SiteHeader />}>
        <AuthSiteHeader />
      </Suspense>

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
                India-First Publishing &amp; Scheduling
              </Badge>
              <div className="md:hidden">
                <IstClock />
              </div>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.12]">
              Publish &amp; schedule your social posts —{" "}
              <span className="text-muted-foreground">without the clutter.</span>
            </h1>

            <p className="text-base text-muted-foreground sm:text-lg leading-relaxed">
              PostSetu is built for Indian creators, small businesses, and solo
              founders. Connect your Instagram Professional accounts and Facebook
              Pages, create your post once, and publish now or schedule in{" "}
              <strong className="font-medium text-foreground">
                Indian Standard Time (IST)
              </strong>
              .
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Suspense
                fallback={
                  <>
                    <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                      Get Started Free
                    </Link>
                    <Link
                      href="/login"
                      className={buttonVariants({ size: "lg", variant: "outline" })}
                    >
                      Log In
                    </Link>
                  </>
                }
              >
                <HeroActions />
              </Suspense>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto max-w-5xl px-4 pb-16 sm:px-6"
        >
          <div className="mb-6 flex items-baseline justify-between">
            <h2
              id="features-heading"
              className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Three Core Capabilities
            </h2>
            <span className="text-xs text-muted-foreground">
              Focused · Fast · Official Meta APIs
            </span>
          </div>

          <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
            {CORE_FEATURES.map((feature) => (
              <Card
                key={feature.step}
                className="flex flex-col justify-between border-border/80 transition-colors hover:border-foreground/25"
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {feature.step}
                    </span>
                    <Badge variant="outline" className="text-[11px] font-normal">
                      {feature.badge}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/80 bg-muted/30">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>PostSetu — Built for Indian creators &amp; businesses.</p>
          <p>Default timezone: IST (Asia/Kolkata, UTC+05:30)</p>
        </div>
      </footer>
    </div>
  );
}
