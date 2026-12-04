import { describe, expect, it } from "vitest";
import { codeMatches, hashCode, newCode, newDownloadToken } from "./lead-codes";

describe("lead codes", () => {
  it("makes 6-digit codes", () => {
    for (let i = 0; i < 50; i++) expect(newCode()).toMatch(/^\d{6}$/);
  });

  it("never stores the code itself", () => {
    const hash = hashCode("lead-1", "123456");
    expect(hash).not.toContain("123456");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("matches only the right code for the right lead", () => {
    const stored = hashCode("lead-1", "123456");
    expect(codeMatches("lead-1", "123456", stored)).toBe(true);
    expect(codeMatches("lead-1", " 123456 ", stored)).toBe(true);
    expect(codeMatches("lead-1", "123457", stored)).toBe(false);
    expect(codeMatches("lead-2", "123456", stored)).toBe(false);
  });

  it("makes unguessable download tokens", () => {
    const token = newDownloadToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(newDownloadToken()).not.toBe(token);
  });
});
