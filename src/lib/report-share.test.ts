import { describe, expect, it } from "vitest";
import { addUnlock, parseUnlockCookie } from "./report-share";

const token = (n: number) => `share-token-${String(n).padStart(6, "0")}`;
const dl = (n: number) => `download-token-${String(n).padStart(4, "0")}`;

describe("unlock cookie", () => {
  it("round-trips links and their download tokens", () => {
    const value = addUnlock(addUnlock(undefined, token(1), dl(1)), token(2), dl(2));
    expect([...parseUnlockCookie(value)]).toEqual([
      [token(1), dl(1)],
      [token(2), dl(2)],
    ]);
  });

  it("re-unlocking a link replaces its token and moves it to the end", () => {
    let value = addUnlock(undefined, token(1), dl(1));
    value = addUnlock(value, token(2), dl(2));
    value = addUnlock(value, token(1), dl(3));
    expect([...parseUnlockCookie(value)]).toEqual([
      [token(2), dl(2)],
      [token(1), dl(3)],
    ]);
  });

  it("keeps only the most recent links", () => {
    let value: string | undefined;
    for (let i = 0; i < 30; i++) value = addUnlock(value, token(i), dl(i));
    const unlocks = parseUnlockCookie(value);
    expect(unlocks.size).toBe(20);
    expect(unlocks.has(token(0))).toBe(false);
    expect(unlocks.get(token(29))).toBe(dl(29));
  });

  it("ignores malformed or tampered entries", () => {
    const value = [
      `${token(1)}~${dl(1)}`,
      "short~" + dl(2),
      `${token(3)}~bad token!`,
      `${token(4)}`,
      `${token(5)}~${dl(5)}~extra`,
    ].join(".");
    expect([...parseUnlockCookie(value)]).toEqual([[token(1), dl(1)]]);
    expect(parseUnlockCookie(undefined).size).toBe(0);
    expect(parseUnlockCookie("").size).toBe(0);
  });
});
