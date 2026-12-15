import { createHash } from "node:crypto";

const DAILY_BUDGET_CENTS = 500;
const DEFAULT_RESERVATION_CENTS = 10;
const DAILY_REQUEST_LIMIT_PER_IP = 10;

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

function localReservation(day: string, ip: string, amountCents: number): BudgetResult {
  const usage = localUsage.get(day) ?? { cents: 0, requestsByIp: new Map<string, number>() };
  const ipRequests = usage.requestsByIp.get(ip) ?? 0;

  if (usage.cents + amountCents > DAILY_BUDGET_CENTS) {
    return { allowed: false, remainingUsd: Math.max(0, DAILY_BUDGET_CENTS - usage.cents) / 100, reason: "daily-budget" };
  }
  if (ipRequests + 1 > DAILY_REQUEST_LIMIT_PER_IP) {
    return { allowed: false, remainingUsd: Math.max(0, DAILY_BUDGET_CENTS - usage.cents) / 100, reason: "ip-limit" };
  }

  usage.cents += amountCents;
  usage.requestsByIp.set(ip, ipRequests + 1);
  localUsage.set(day, usage);
  return { allowed: true, remainingUsd: (DAILY_BUDGET_CENTS - usage.cents) / 100 };
}

/**
 * Reserves estimated application budget before each provider attempt.
 * Gemini reserves $0.10; Claude Bedrock reserves $0.50. This is an application
 * guardrail, not an exact provider-billing cap. Production requires shared Redis.
 */
export async function reserveAiBudget(
  ipAddress: string,
  env: BudgetEnvironment = process.env,
  now = new Date(),
  fetcher: typeof fetch = fetch,
  reservationCents = DEFAULT_RESERVATION_CENTS,
): Promise<BudgetResult> {
  if (!Number.isInteger(reservationCents) || reservationCents < 1 || reservationCents > DAILY_BUDGET_CENTS) {
    throw new Error("AI budget reservation must be between 1 and 500 cents.");
  }

  const day = now.toISOString().slice(0, 10);
  const ipHash = hashIp(ipAddress);
  const redisUrl = env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    if (env.NODE_ENV === "production") {
      throw new Error("A shared Upstash Redis budget store is required in production.");
    }
    return localReservation(day, ipHash, reservationCents);
  }

  const globalKey = \`meterwise:ai:budget:\${day}\`;
  const ipKey = \`meterwise:ai:ip:\${day}:\${ipHash}\`;
  const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const ttl = Math.ceil((nextUtcMidnight - now.getTime()) / 1000) + 86_400;

  const response = await fetcher(redisUrl, {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${redisToken}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL",
      reserveScript,
      2,
      globalKey,
      ipKey,
      reservationCents,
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

// Backward-compatible export for the existing budget unit tests.
export const reserveGeminiBudget = reserveAiBudget;

export function resetLocalGeminiBudgetForTests(): void {
  localUsage.clear();
}
