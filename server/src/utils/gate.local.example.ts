import type { GateFn } from "./passwordGate";

/**
 * PRIVATE unlock scheme — TEMPLATE.
 *
 *   1. Copy this file to `gate.local.ts` (that name is gitignored).
 *   2. Keep exactly ONE `runGate` export uncommented.
 *   3. Edit it to whatever rule you want.
 *
 * `runGate(input, now)` must return { ok, base }:
 *   - ok:false  -> reject the login (your prefix/suffix/PIN didn't match)
 *   - base      -> the password to verify AFTER you strip your extras off
 *
 * All verifying AND stripping lives here, in this one function. If `gate.local.ts`
 * is missing, the app falls back to using the password as-is (no transform).
 */

const IST_OFFSET_MIN = 5 * 60 + 30; // India Standard Time = UTC+5:30
const pad2 = (n: number) => String(n).padStart(2, "0");

/** Current IST day-of-month and hour (24h), timezone-independent. */
function istParts(now: Date): { day: number; hour: number } {
  const ist = new Date(now.getTime() + IST_OFFSET_MIN * 60_000);
  return { day: ist.getUTCDate(), hour: ist.getUTCHours() };
}

//---- Option Z: no transform at all — just the plain password ----
export const runGate: GateFn = (input) => ({ ok: true, base: input });
