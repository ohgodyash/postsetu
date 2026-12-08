import Link from "next/link";
import { redirect } from "next/navigation";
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
import { IST_TIMEZONE, utcIsoToIstInputs } from "@/lib/ist";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

interface CalendarPostRow {
  id: string;
  caption: string;
  status: string;
  scheduled_at: string | null;
  created_at: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export default async function CalendarPage(props: {
  searchParams: Promise<{ month?: string }>;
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

  const { month: monthParam } = await props.searchParams;
  const nowIst = utcIsoToIstInputs(new Date().toISOString()).date;
  const [defaultYear, defaultMonth] = nowIst.split("-").map(Number);

  let year = defaultYear;
  let month = defaultMonth; // 1..12
  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split("-").map(Number);
    if (m >= 1 && m <= 12) {
      year = y;
      month = m;
    }
  }

  const monthStr = `${year}-${String(month).padStart(2, "0")}`;
  const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
  const nextMonthDate = new Date(Date.UTC(year, month, 1));
  const prevMonthStr = `${prevMonthDate.getUTCFullYear()}-${String(prevMonthDate.getUTCMonth() + 1).padStart(2, "0")}`;
  const nextMonthStr = `${nextMonthDate.getUTCFullYear()}-${String(nextMonthDate.getUTCMonth() + 1).padStart(2, "0")}`;

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, 15)));

  const { data: posts } = await supabase
    .from("posts")
    .select("id, caption, status, scheduled_at, created_at")
    .order("scheduled_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(100);

  const postsByDay = new Map<number, CalendarPostRow[]>();
  for (const post of (posts ?? []) as CalendarPostRow[]) {
    const refIso = post.scheduled_at || post.created_at;
    const ist = utcIsoToIstInputs(refIso);
    if (ist.date.startsWith(monthStr)) {
      const dayNum = Number(ist.date.split("-")[2]);
      const list = postsByDay.get(dayNum) ?? [];
      list.push(post);
      postsByDay.set(dayNum, list);
    }
  }

  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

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
              Content Calendar (IST)
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Monthly view of your scheduled and published posts in Indian
              Standard Time.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/calendar?month=${prevMonthStr}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              ← Prev
            </Link>
            <span className="min-w-32 text-center text-sm font-medium">
              {monthLabel}
            </span>
            <Link
              href={`/dashboard/calendar?month=${nextMonthStr}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Next →
            </Link>
            <Link href="/dashboard/compose" className={buttonVariants({ size: "sm" })}>
              + New Post
            </Link>
          </div>
        </div>

        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{monthLabel}</CardTitle>
            <CardDescription>
              Click any scheduled post to edit or manage it in your Queue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted-foreground mb-2">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-7 sm:gap-1.5">
              {cells.map((day, idx) => {
                if (!day) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="hidden min-h-24 rounded-md bg-muted/20 sm:block"
                    />
                  );
                }

                const dayPosts = postsByDay.get(day) ?? [];
                const isToday =
                  `${monthStr}-${String(day).padStart(2, "0")}` === nowIst;

                return (
                  <div
                    key={day}
                    className={`min-h-24 rounded-md border p-2 text-xs ${
                      isToday
                        ? "border-foreground bg-foreground/5"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        className={`font-mono font-semibold ${
                          isToday ? "text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {day}
                      </span>
                      {isToday && (
                        <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                          Today
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-1">
                      {dayPosts.slice(0, 3).map((post) => {
                        const time = utcIsoToIstInputs(
                          post.scheduled_at || post.created_at
                        ).time;
                        return (
                          <Link
                            key={post.id}
                            href="/dashboard/schedule"
                            className="block truncate rounded border border-border/80 bg-background px-1.5 py-1 text-[11px] hover:border-foreground/50"
                            title={post.caption || "(Media post)"}
                          >
                            <span className="font-mono text-muted-foreground">
                              {time}
                            </span>{" "}
                            <span className="font-medium">
                              {post.caption || "Media post"}
                            </span>
                          </Link>
                        );
                      })}
                      {dayPosts.length > 3 && (
                        <Link
                          href="/dashboard/schedule"
                          className="block text-[10px] text-muted-foreground underline"
                        >
                          +{dayPosts.length - 3} more
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
