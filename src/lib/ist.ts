/**
 * Utilities for formatting and converting dates/times in Indian Standard Time (IST / Asia/Kolkata, UTC+05:30).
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

export function formatDateTimeInIST(date: Date): string {
  return `${formatDateInIST(date)}, ${new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date)} IST`;
}

/**
 * Converts a date ("YYYY-MM-DD") and time ("HH:mm") entered in IST (UTC+05:30)
 * into a UTC ISO-8601 string for PostgreSQL timestamptz storage.
 */
export function istDateTimeToUtcIso(dateStr: string, timeStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
    throw new Error("Please enter a valid date and time in IST.");
  }
  const parsed = new Date(`${dateStr}T${timeStr}:00+05:30`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid IST date or time.");
  }
  return parsed.toISOString();
}

/**
 * Converts a UTC ISO timestamp into { date: "YYYY-MM-DD", time: "HH:mm" } in IST.
 */
export function utcIsoToIstInputs(iso: string): { date: string; time: string } {
  const dateObj = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(dateObj);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === "24" ? "00" : map.hour;
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${hour}:${map.minute}`,
  };
}

export function getDefaultIstScheduleInputs(minutesAhead = 15): {
  date: string;
  time: string;
} {
  const target = new Date(Date.now() + minutesAhead * 60 * 1000);
  return utcIsoToIstInputs(target.toISOString());
}
