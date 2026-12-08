import test from "node:test";
import assert from "node:assert/strict";
import { istDateTimeToUtcIso, utcIsoToIstInputs } from "./ist.ts";

test("istDateTimeToUtcIso converts IST (UTC+05:30) to exact UTC ISO", () => {
  // 18:30 IST = 13:00 UTC on the same day
  const utc = istDateTimeToUtcIso("2026-12-08", "18:30");
  assert.equal(utc, "2026-12-08T13:00:00.000Z");
});

test("istDateTimeToUtcIso handles midnight IST crossing UTC date boundary", () => {
  // 02:00 IST on Dec 9 = 20:30 UTC on Dec 8
  const utc = istDateTimeToUtcIso("2026-12-09", "02:00");
  assert.equal(utc, "2026-12-08T20:30:00.000Z");
});

test("utcIsoToIstInputs round-trips back to IST date and time", () => {
  const ist = utcIsoToIstInputs("2026-12-08T20:30:00.000Z");
  assert.deepEqual(ist, { date: "2026-12-09", time: "02:00" });
});

test("istDateTimeToUtcIso rejects malformed date or time", () => {
  assert.throws(() => istDateTimeToUtcIso("08-12-2026", "18:30"));
  assert.throws(() => istDateTimeToUtcIso("2026-12-08", "6pm"));
});
