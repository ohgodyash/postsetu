/**
 * Utilities for formatting dates and times in Indian Standard Time (IST / Asia/Kolkata).
 */

export const IST_TIMEZONE = "Asia/Kolkata";

export function formatTimeInIST(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatDateInIST(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
