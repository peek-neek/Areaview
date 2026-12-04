import { describe, expect, it } from "vitest";
import {
  isPlausibleName,
  leadInputSchema,
  maskEmail,
  maskPhone,
  normalizePhone,
} from "./lead-validation";

describe("normalizePhone", () => {
  it.each([
    ["(416) 555-0123", null], // 555-01xx: reserved for fiction
    ["+1 416 555 0199", null],
    ["(416) 204-0123", "+14162040123"],
    ["+1 416 204 0199", "+14162040199"],
    ["4162040199", "+14162040199"],
    ["1-416-204-0199", "+14162040199"],
    ["(212) 736-5000", "+12127365000"], // US
  ])("%s → %s", (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });

  it.each(["111-111-1111", "123", "", "not a phone", "+44 20 7946 0958"])(
    "rejects %s",
    (raw) => {
      expect(normalizePhone(raw)).toBeNull();
    },
  );
});

describe("isPlausibleName", () => {
  it.each(["Jane Doe", "Li", "José Álvarez", "Mary-Kate O'Neil"])("accepts %s", (n) => {
    expect(isPlausibleName(n)).toBe(true);
  });
  it.each(["J", "asdf", "qwerty", "1234", "aaaa", "   "])("rejects %s", (n) => {
    expect(isPlausibleName(n)).toBe(false);
  });
});

describe("leadInputSchema", () => {
  const valid = {
    name: "Jane Doe",
    email: "Jane@Example.com",
    phone: "416-204-0199",
    channel: "sms",
    consent: true,
    website: "",
  };

  it("normalizes email and phone", () => {
    const parsed = leadInputSchema.parse(valid);
    expect(parsed.email).toBe("jane@example.com");
    expect(parsed.phone).toBe("+14162040199");
  });

  it("requires consent", () => {
    expect(leadInputSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });

  it("rejects a filled honeypot", () => {
    expect(leadInputSchema.safeParse({ ...valid, website: "spam.com" }).success).toBe(false);
  });

  it("rejects a fake phone", () => {
    expect(leadInputSchema.safeParse({ ...valid, phone: "555-0123" }).success).toBe(false);
  });
});

describe("masks", () => {
  it("masks an email", () => expect(maskEmail("jane@gmail.com")).toBe("j•••@gmail.com"));
  it("masks a phone", () => expect(maskPhone("+14162040199")).toBe("•••-•••-0199"));
});
