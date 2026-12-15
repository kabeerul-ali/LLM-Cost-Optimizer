import { createHash } from "node:crypto";

const DAILY_BUDGET_CENTS = 500;
const RESERVATION_CENTS_PER_REQUEST = 10;
const DAILY_REQUEST_LIMIT_PER_IP = 10;
const REDIS_TTL_SECONDS = 172_800;

type BudgetEnvironment = {
  NODE_ENV?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
};

type BudgetResult = {
  allowed: boolean;
  remainingUsd: number;
  reason?: "daily-budget" | "ip-limit";
};

type RedisPipelineResponse = {
  result?: unknown;
  error?: string;
};

const localUsage = new Map<string, { cents: number; requestsByIp: Map<string, number> }>();

const reserveScript = [
  "local total = tonumber(redis.call('GET', KEYS[1]) or '0')",
  "local perIp = tonumber(redis.call('GET', KEYS[2]) or '0')",
  "local amount = tonumber(ARGV[1])",
  "local cap = tonumber(ARGV[2])",
  "local ipCap = tonumber(ARGV[3])",
  "local ttl = tonumber(ARGV[4])",
  "if total + amount > cap then return {0, total, perIp, 1} end",
  "if perIp + 1 > ipCap then return {0, total, perIp, 2} end",
  "total = redis.call('INCRBY', KEYS[1], amount)",
  "perIp = redis.call('INCR', KEYS[2])",
  "redis.call('EXPIRE', KEYS[1], ttl)",
  "redis.call('EXPIRE', KEYS[2], ttl)",
  "return {1, total, perIp, 0}",
].join("\n");

function hashIp(ip: string): string {
  return createHash("sha256").update(ip || "unknown").digest("hex").slice(0, 24);
}

function localReservation(day: string, ip: string): BudgetResult {
  const usage = localUsage.get(day) ?? { cents: 0, requestsByIp: new Map<string, number>() };
  const ipRequests = usage.requestsByIp.get(ip) ?? 0;

  if (usage.cents + RESERVATION_CENTS_PER_REQUEST > DAILY_BUDGET_CENTS) {
    return { allowed: false, remainingUsd: Math.max(0, DAILY_BUDGET_CENTS - usage.cents) / 100, reason: "daily-budget" };
  }
  if (ipRequests + 1 > DAILY_REQUEST_LIMIT_PER_IP) {
    return { allowed: false, remainingUsd: Math.max(0, DAILY_BUDGET_CENTS - usage.cents) / 100, reason: "ip-limit" };
  }

  usage.cents += RESERVATION_CENTS_PER_REQUEST;
  usage.requestsByIp.set(ip, ipRequests + 1);
  localUsage.set(day, usage);
  return { allowed: true, remainingUsd: (DAILY_BUDGET_CENTS - usage.cents) / 100 };
}

/**
 * Reserves $0.10 before each provider call. At most 50 reservations can be
 * made per UTC day, so the application never intentionally submits more than
 * $5.00 of reserved Gemini capacity. Production requires shared Redis storage.
 */
export async function reserveGeminiBudget(
  ipAddress: string,
  env: BudgetEnvironment = process.env,
  now = new Date(),
  fetcher: typeof fetch = fetch,
): Promise<BudgetResult> {
  const day = now.toISOString().slice(0, 10);
  const ipHash = hashIp(ipAddress);
  const redisUrl = env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    if (env.NODE_ENV === "production") {
      throw new Error("A shared Upstash Redis budget store is required in production.");
    }
    return localReservation(day, ipHash);
  }

  const globalKey = `meterwise:gemini:budget:${day}`;
  const ipKey = `meterwise:gemini:ip:${day}:${ipHash}`;
  const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const ttl = Math.ceil((nextUtcMidnight - now.getTime()) / 1000) + 86_400;

  const response = await fetcher(redisUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL",
      reserveScript,
      2,
      globalKey,
      ipKey,
      RESERVATION_CENTS_PER_REQUEST,
      DAILY_BUDGET_CENTS,
      DAILY_REQUEST_LIMIT_PER_IP,
      ttl,
    ]),
    cache: "no-store",
  });

  if (!response.ok) throw new Error("The shared AI budget store is unavailable.");
  const payload = await response.json() as RedisPipelineResponse;
  if (payload.error || !Array.isArray(payload.result) || payload.result.length < 4) {
    throw new Error("The shared AI budget store returned an invalid response.");
  }

  const [allowed, usedCents, , reasonCode] = payload.result.map(Number);
  if (allowed !== 1) {
    return {
      allowed: false,
      remainingUsd: Math.max(0, DAILY_BUDGET_CENTS - usedCents) / 100,
      reason: reasonCode === 2 ? "ip-limit" : "daily-budget",
    };
  }

  return {
    allowed: true,
    remainingUsd: Math.max(0, DAILY_BUDGET_CENTS - usedCents) / 100,
  };
}

export function resetLocalGeminiBudgetForTests(): void {
  localUsage.clear();
}
