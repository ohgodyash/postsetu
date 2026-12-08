import { IstClock } from "@/components/ist-clock";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-10 border-b border-border/80 bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* Original geometric bridge ("Setu") mark */}
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground text-background"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M3 16c3-6 15-6 18 0" />
                <path d="M7 16v3" />
                <path d="M17 16v3" />
                <path d="M3 19h18" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold tracking-tight leading-none">
                PostSetu
              </span>
              <span className="text-[11px] text-muted-foreground mt-0.5">
                India-First Social Bridge
              </span>
            </div>
          </div>

          <IstClock />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-5xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
          <div className="max-w-2xl space-y-5">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
              Phase 1 · Foundation Ready
            </Badge>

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
              <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span>Account Login &amp; Meta Connect coming in Phases 2–4</span>
              </div>
            </div>
          </div>
        </section>

        {/* Three Core Features */}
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

      {/* Footer */}
      <footer className="border-t border-border/80 bg-muted/30">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>PostSetu — Built for Indian creators &amp; businesses.</p>
          <p>Default timezone: IST (Asia/Kolkata, UTC+05:30)</p>
        </div>
      </footer>
    </div>
  );
}
