/**
 * Persist the unlocked vault session (opt-in) so a refresh — or coming back a
 * few days later — doesn't force re-entering the master password.
 *
 * This app derives the encryption key from the master on the server for *every*
 * request, so "staying logged in" fundamentally requires keeping the master
 * available in the browser. To avoid storing it in plaintext we encrypt it with
 * AES-GCM (Web Crypto) using a random per-save salt + IV.
 *
 * Honest caveat: the key is derived from an app-level constant that ships in the
 * bundle, so this is obfuscation-grade, not a true secret — it stops casual
 * inspection of localStorage, but a determined attacker with the code can still
 * reverse it. It only ever lives on the user's own device, and only when they
 * tick "Remember me".
 */

const SESSION_KEY = "vault_session";

/** How long an unlock stays valid. Sliding — renewed on every visit. */
export const SESSION_TTL_DAYS = 7;

/** Static, ships in the bundle. Not a real secret — see caveat above. */
const APP_SECRET = "pv-session-key-v1";

interface StoredSession {
  v: 1;
  salt: string; // base64
  iv: string; // base64
  data: string; // base64 ciphertext of the master
  expiresAt: number; // epoch ms
}

function toB64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function deriveKey(salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(APP_SECRET),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Encrypt the master and store it with a fresh (sliding) expiry. */
export async function saveSession(master: string): Promise<void> {
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(salt);
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(master),
      ),
    );

    const payload: StoredSession = {
      v: 1,
      salt: toB64(salt),
      iv: toB64(iv),
      data: toB64(cipher),
      expiresAt: Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch {
    // storage/crypto unavailable (private mode, insecure context) — just skip
  }
}

/** Decrypt and return the stored master if a non-expired session exists. */
export async function loadSession(): Promise<string | null> {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const p = JSON.parse(raw) as StoredSession;
    if (p.v !== 1 || typeof p.expiresAt !== "number" || Date.now() > p.expiresAt) {
      clearSession();
      return null;
    }

    const key = await deriveKey(fromB64(p.salt));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(p.iv) },
      key,
      fromB64(p.data),
    );
    return new TextDecoder().decode(plain);
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
