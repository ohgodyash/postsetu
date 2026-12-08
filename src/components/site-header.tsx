import Link from "next/link";
import { IstClock } from "@/components/ist-clock";
import { Button, buttonVariants } from "@/components/ui/button";

interface SiteHeaderProps {
  userEmail?: string | null;
}

const AUTH_NAV_LINKS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/accounts", label: "Accounts" },
  { href: "/dashboard/compose", label: "Compose" },
  { href: "/dashboard/calendar", label: "Calendar" },
  { href: "/dashboard/schedule", label: "Schedule" },
  { href: "/dashboard/settings", label: "Settings" },
] as const;

export function SiteHeader({ userEmail }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border/80 bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href={userEmail ? "/dashboard" : "/"} className="flex items-center gap-2.5">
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
            <span className="mt-0.5 hidden text-[11px] text-muted-foreground sm:block">
              India-First Social Bridge
            </span>
          </div>
        </Link>

        {userEmail && (
          <nav
            aria-label="Workspace navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {AUTH_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          <div className={userEmail ? "hidden lg:block" : "hidden md:block"}>
            <IstClock />
          </div>

          {userEmail ? (
            <form action="/auth/signout" method="post">
              <Button variant="outline" size="sm" type="submit">
                Sign Out
              </Button>
            </form>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Log In
              </Link>
              <Link href="/signup" className={buttonVariants({ size: "sm" })}>
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>

      {userEmail && (
        <nav
          aria-label="Mobile workspace navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-border/60 px-4 py-1.5 md:hidden"
        >
          {AUTH_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={buttonVariants({ variant: "ghost", size: "xs" })}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
