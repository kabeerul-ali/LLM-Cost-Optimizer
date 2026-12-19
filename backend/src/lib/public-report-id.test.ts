import { describe, expect, it } from "vitest";
import { createPublicReportId, isValidPublicReportId } from "./public-report-id";

describe("public report identifiers", () => {
  it("creates URL-safe 192-bit identifiers", () => {
    const id = createPublicReportId();
    expect(id).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(isValidPublicReportId(id)).toBe(true);
  });

  it("rejects malformed identifiers", () => {
    expect(isValidPublicReportId("short")).toBe(false);
    expect(isValidPublicReportId("../private")).toBe(false);
    expect(isValidPublicReportId("a".repeat(33))).toBe(false);
  });
});
