import { describe, expect, it } from "vitest";
import { isValidPublicReportId } from "./public-report-id";

describe("public report access boundary", () => {
  it("only accepts opaque 32-character report tokens", () => {
    expect(isValidPublicReportId("Abcdefghijklmnopqrstuvwxyz123456")).toBe(true);
    expect(isValidPublicReportId("kabeerul")).toBe(false);
    expect(isValidPublicReportId("")).toBe(false);
  });
});
