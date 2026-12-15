import { describe, expect, it } from "vitest";
import { checkLeadRateLimit } from "./lead-rate-limit";

describe("checkLeadRateLimit", () => {
  it("allows five submissions and blocks the sixth in a local one-hour window", async () => {
    const ip = "lead-rate-limit-test-unique";
    const env = { NODE_ENV: "test" } as NodeJS.ProcessEnv;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = await checkLeadRateLimit(ip, env, fetch, 1_800_000_000_000);
      expect(result.allowed).toBe(true);
    }

    const blocked = await checkLeadRateLimit(ip, env, fetch, 1_800_000_000_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("starts a fresh window after the previous window expires", async () => {
    const ip = "lead-rate-limit-expiry-test";
    const env = { NODE_ENV: "test" } as NodeJS.ProcessEnv;
    const first = await checkLeadRateLimit(ip, env, fetch, 1_800_000_000_000);
    const afterExpiry = await checkLeadRateLimit(ip, env, fetch, 1_800_003_601_000);
    expect(first.allowed).toBe(true);
    expect(afterExpiry.allowed).toBe(true);
  });
});
