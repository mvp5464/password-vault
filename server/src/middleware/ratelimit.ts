type Bucket = {
  count: number;
  resetAt: number;
};

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 100;

const bucket: Bucket = {
  count: 0,
  resetAt: Date.now() + WINDOW_MS,
};

export function rateLimit(): boolean {
  const now = Date.now();

  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + WINDOW_MS;
  }

  bucket.count++;

  return bucket.count <= MAX_REQUESTS;
}
