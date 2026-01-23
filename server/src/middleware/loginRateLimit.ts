const LOGIN_WINDOW_MS = 60_000;
const MAX_LOGIN_ATTEMPTS = 10;

let attempts = 0;
let resetAt = Date.now() + LOGIN_WINDOW_MS;

export function loginRateLimit(): boolean {
  const now = Date.now();

  if (now > resetAt) {
    attempts = 0;
    resetAt = now + LOGIN_WINDOW_MS;
  }

  attempts++;

  return attempts <= MAX_LOGIN_ATTEMPTS;
}
