import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const count = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: async () => ({ users: { getUser } }),
}));
vi.mock("@/server/db", () => ({ db: { usageEvent: { count, create: vi.fn() } } }));

const { assertFreeAccount, inboxKey, inboxOf } = await import("./free-account");

const user = (emailAddress: string | null, status = "verified") => ({
  primaryEmailAddress: emailAddress ? { emailAddress, verification: { status } } : null,
});

beforeEach(() => {
  getUser.mockReset();
  count.mockReset().mockResolvedValue(0);
});

describe("inboxOf", () => {
  it("treats tags, case and Gmail dots as one inbox", () => {
    expect(inboxOf("Jane.Doe+2@GMail.com")).toBe("janedoe@gmail.com");
    expect(inboxOf("jane.doe@googlemail.com")).toBe("janedoe@gmail.com");
    expect(inboxOf("jane.doe+x@outlook.com")).toBe("jane.doe@outlook.com");
  });

  it("rejects addresses that aren't one", () => {
    expect(inboxOf("nope")).toBeNull();
    expect(inboxOf("+tag@example.com")).toBeNull();
    expect(inboxOf("a@b@c")).toBeNull();
  });

  it("keys inboxes by hash, never the address", () => {
    const key = inboxKey("Jane.Doe+2@gmail.com")!;
    expect(key).toBe(inboxKey("janedoe@gmail.com"));
    expect(key).toMatch(/^inbox:[0-9a-f]{64}$/);
    expect(key).not.toContain("jane");
  });
});

describe("assertFreeAccount", () => {
  it("allows a verified, real inbox with free analyses left", async () => {
    getUser.mockResolvedValue(user("jane@example.com"));
    count.mockResolvedValue(1);
    await expect(assertFreeAccount("u1")).resolves.toBe(inboxKey("jane@example.com"));
  });

  it.each([
    ["an unverified email", user("jane@example.com", "unverified"), "free_needs_verified_email"],
    ["no email", user(null), "free_needs_verified_email"],
    ["a throwaway inbox", user("x@mailinator.com"), "free_needs_real_email"],
  ])("refuses %s", async (_, u, message) => {
    getUser.mockResolvedValue(u);
    await expect(assertFreeAccount("u1")).rejects.toThrow(message);
  });

  it("refuses an inbox whose free analyses another account used", async () => {
    getUser.mockResolvedValue(user("jane+alt@example.com"));
    count.mockResolvedValue(2);
    await expect(assertFreeAccount("u2")).rejects.toThrow("free_used_by_inbox");
  });

  it("counts every analysis a comparison is about to start", async () => {
    getUser.mockResolvedValue(user("jane@example.com"));
    count.mockResolvedValue(1);
    await expect(assertFreeAccount("u1", 2)).rejects.toThrow("free_used_by_inbox");
  });

  it("lets the analysis through when Clerk can't be reached", async () => {
    getUser.mockRejectedValue(new Error("down"));
    await expect(assertFreeAccount("u1")).resolves.toBeNull();
  });
});
