/**
 * Public gate loader.
 *
 * The ACTUAL unlock scheme lives in a private, gitignored file:
 *
 *     src/utils/gate.local.ts   (must export `runGate`)
 *
 * That file is NOT committed, so every user/deployment defines their own rule
 * without it ever reaching git — add the date twice, add nothing (plain
 * password), require a PIN, etc. Copy `gate.local.example.ts` to
 * `gate.local.ts` and edit it. ALL verifying and stripping happens inside that
 * single `runGate` function.
 *
 * If no private file is present we fall back to a pass-through (the password is
 * used as-is, no transform), so a fresh clone still runs normally.
 */

export interface GateResult {
  /** false rejects the login outright (e.g. wrong time prefix/suffix). */
  ok: boolean;
  /** The password to actually verify, after your extras have been stripped. */
  base: string;
}

export type GateFn = (input: string, now?: Date) => GateResult;

/** Used when no private gate.local.ts exists: no transform, plain password. */
const passthrough: GateFn = (input) => ({ ok: true, base: input });

let gate: GateFn = passthrough;

try {
  // Variable specifier => not statically resolved, so tsc/Bun don't require the
  // gitignored file to exist at build time.
  const localPath = "./gate.local.ts";
  const mod = (await import(localPath)) as { runGate?: GateFn };
  if (typeof mod.runGate === "function") {
    gate = mod.runGate;
  } else {
    console.warn(
      "[passwordGate] gate.local.ts found but has no `runGate` export — using pass-through.",
    );
  }
} catch {
  console.warn(
    "[passwordGate] no private gate.local.ts — using pass-through (plain password).",
  );
}

/** Run the active gate (verify + strip), delegating to the private scheme. */
export function applyGate(input: string, now: Date = new Date()): GateResult {
  return gate(input, now);
}
