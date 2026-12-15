import { createHash } from "node:crypto";

const WINDOW_SECONDS = 60 * 60;
const MAX_SUBMISSIONS_PER_WINDOW = 5;
const localWindows = new Map<string, { count: number; expiresAt: number }>();

const rateLimitScript = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('TTL', KEYS[1])",
  "return {count, ttl}",
].join("\n");

type RedisResult = { result?: unknown; error?: string };

export async function checkLeadRateLimit(
  ipAddress: string,
  env: NodeJS.ProcessEnv = process.env,
  fetcher: typeof fetch = fetch,
  now = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const ipHash = createHash("sha256").update(ipAddress || "unknown").digest("hex").slice(0, 24);
  const key = `meterwise:lead:rate:${ipHash}`;
  const redisUrl = env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    if (env.NODE_ENV === "production") throw new Error("Shared rate-limit storage is required in production.");
    const current = localWindows.get(key);
    if (!current || current.expiresAt <= now) {
      localWindows.set(key, { count: 1, expiresAt: now + WINDOW_SECONDS * 1000 });
      return { allowed: true, retryAfterSeconds: WINDOW_SECONDS };
    }
    current.count += 1;
    return {
      allowed: current.count <= MAX_SUBMISSIONS_PER_WINDOW,
      retryAfterSeconds: Math.max(1, Math.ceil((current.expiresAt - now) / 1000)),
    };
  }

  const response = await fetcher(redisUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", rateLimitScript, 1, key, WINDOW_SECONDS]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Shared lead rate-limit storage is unavailable.");
  const payload = await response.json() as RedisResult;
  if (payload.error || !Array.isArray(payload.result) || payload.result.length < 2) {
    throw new Error("Shared lead rate-limit storage returned an invalid response.");
  }
  const [count, ttl] = payload.result.map(Number);
  return {
    allowed: count <= MAX_SUBMISSIONS_PER_WINDOW,
    retryAfterSeconds: Math.max(1, Number.isFinite(ttl) ? ttl : WINDOW_SECONDS),
  };
}
