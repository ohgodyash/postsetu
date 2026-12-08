"use client";

import { useEffect, useState } from "react";
import { formatDateInIST, formatTimeInIST } from "@/lib/ist";

/**
 * Displays the current live time in Indian Standard Time (IST).
 * Uses a client-side effect after mount to avoid hydration mismatches.
 */
export function IstClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!now) {
    return (
      <div
        className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-muted-foreground"
        aria-label="Indian Standard Time"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span>IST (Asia/Kolkata)</span>
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-xs"
      aria-label="Current Indian Standard Time"
    >
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      <span className="hidden sm:inline text-muted-foreground">
        {formatDateInIST(now)} ·
      </span>
      <span className="font-mono tabular-nums">{formatTimeInIST(now)}</span>
      <span className="font-semibold text-amber-700 dark:text-amber-400">IST</span>
    </div>
  );
}
