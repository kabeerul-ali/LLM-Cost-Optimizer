import { randomBytes } from "node:crypto";

const PUBLIC_REPORT_ID_PATTERN = /^[A-Za-z0-9_-]{32}$/;

/** Creates an unguessable, URL-safe bearer token for a public report. */
export function createPublicReportId(): string {
  return randomBytes(24).toString("base64url");
}

export function isValidPublicReportId(value: string): boolean {
  return PUBLIC_REPORT_ID_PATTERN.test(value);
}
