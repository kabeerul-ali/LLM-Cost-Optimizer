import { beforeEach, describe, expect, it } from "vitest";
import { reserveGeminiBudget, resetLocalGeminiBudgetForTests } from "./gemini-budget";

describe("Gemini daily budget guard", () => {
  beforeEach(() => resetLocalGeminiBudgetForTests());

  it("reserves no more than the $5 daily application budget", async () => {
    const env = { NODE_ENV: "development" };
    const now = new Date("2026-12-15T12:00:00.000Z");
    const results = await Promise.all(
      Array.from({ length: 51 }, (_, index) =>
        reserveGeminiBudget(`network-${index}`, env, now),
      ),
    );
    expect(results.filter((item) => item.allowed)).toHaveLength(50);
    expect(results.filter((item) => !item.allowed)).toHaveLength(1);
    expect(results.find((item) => !item.allowed)?.remainingUsd).toBe(0);
  });

  it("limits each IP to ten requests per UTC day", async () => {
    const env = { NODE_ENV: "development" };
    const now = new Date("2026-12-15T12:00:00.000Z");
    const results = await Promise.all(
      Array.from({ length: 11 }, () => reserveGeminiBudget("same-network", env, now)),
    );
    expect(results.filter((item) => item.allowed)).toHaveLength(10);
    expect(results.find((item) => !item.allowed)?.reason).toBe("ip-limit");
  });

  it("resets the local development budget on a new UTC day", async () => {
    const env = { NODE_ENV: "development" };
    await reserveGeminiBudget("same-network", env, new Date("2026-12-15T23:59:00.000Z"));
    const nextDay = await reserveGeminiBudget("same-network", env, new Date("2026-12-16T00:01:00.000Z"));
    expect(nextDay.allowed).toBe(true);
    expect(nextDay.remainingUsd).toBe(4.9);
  });


  it("uses the higher reservation amount for Claude fallback attempts", async () => {
    const env = { NODE_ENV: "development" };
    const now = new Date("2026-12-15T12:00:00.000Z");
    const results = await Promise.all(
      Array.from({ length: 11 }, (_, index) =>
        reserveGeminiBudget(`claude-network-${index}`, env, now, fetch, 50),
      ),
    );
    expect(results.filter((item) => item.allowed)).toHaveLength(10);
    expect(results.filter((item) => !item.allowed)).toHaveLength(1);
    expect(results.find((item) => !item.allowed)?.remainingUsd).toBe(0);
  });

  it("fails closed in production when shared Redis is not configured", async () => {
    await expect(
      reserveGeminiBudget("visitor", { NODE_ENV: "production" }),
    ).rejects.toThrow(/shared Upstash Redis budget store/);
  });
});
