import { describe, expect, it } from "vitest";
import { hasMailServer, isDisposableEmail } from "./lead-checks";

describe("isDisposableEmail", () => {
  it("flags throwaway inboxes", () => {
    expect(isDisposableEmail("x@mailinator.com")).toBe(true);
    expect(isDisposableEmail("x@MAILINATOR.com")).toBe(true);
  });
  it("allows normal providers", () => {
    expect(isDisposableEmail("x@gmail.com")).toBe(false);
    expect(isDisposableEmail("x@rogers.com")).toBe(false);
  });
});

describe("hasMailServer", () => {
  it("is true for a real mail domain", async () => {
    expect(await hasMailServer("someone@gmail.com")).toBe(true);
  });
  it("is false for a domain that doesn't exist", async () => {
    expect(await hasMailServer("someone@no-such-domain-areaview-test.invalid")).toBe(false);
  });
});
