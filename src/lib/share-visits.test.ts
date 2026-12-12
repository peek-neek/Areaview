import { describe, expect, it } from "vitest";
import { isBotAgent, visitDevice, visitSource } from "./share-visits";

describe("visitSource", () => {
  it("counts no referrer as direct (texts, chat apps, pasted links)", () => {
    expect(visitSource(null, null)).toBe("direct");
    expect(visitSource("", undefined)).toBe("direct");
    expect(visitSource("not a url", null)).toBe("direct");
  });

  it("reads the referring site", () => {
    expect(visitSource("https://l.facebook.com/l.php?u=x", null)).toBe("facebook");
    expect(visitSource("https://m.facebook.com/", null)).toBe("facebook");
    expect(visitSource("https://l.instagram.com/", null)).toBe("instagram");
    expect(visitSource("https://www.linkedin.com/feed", null)).toBe("linkedin");
    expect(visitSource("https://t.co/abc", null)).toBe("x");
    expect(visitSource("https://www.google.ca/", null)).toBe("search");
    expect(visitSource("https://www.bing.com/search?q=x", null)).toBe("search");
    expect(visitSource("https://realtor-blog.example/listing", null)).toBe("other");
  });

  it("puts webmail under email, not search", () => {
    expect(visitSource("https://mail.google.com/mail/u/0", null)).toBe("email");
    expect(visitSource("https://outlook.live.com/mail/", null)).toBe("email");
  });

  it("treats our own pages as direct", () => {
    expect(visitSource("https://areaview.ca/share/abc", null, "areaview.ca")).toBe("direct");
    expect(visitSource("https://www.areaview.ca/x", null, "areaview.ca")).toBe("direct");
  });

  it("prefers a tag on the link", () => {
    expect(visitSource("https://www.google.com/", "newsletter")).toBe("email");
    expect(visitSource(null, "IG")).toBe("instagram");
    expect(visitSource(null, "sms")).toBe("direct");
    expect(visitSource(null, "open-house-flyer")).toBe("other");
  });
});

describe("visitDevice", () => {
  it("tells phones, tablets and computers apart", () => {
    expect(
      visitDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"),
    ).toBe("mobile");
    expect(
      visitDevice("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36"),
    ).toBe("mobile");
    expect(visitDevice("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15")).toBe("tablet");
    expect(
      visitDevice("Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131 Safari/537.36"),
    ).toBe("tablet");
    expect(
      visitDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 15_1) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15"),
    ).toBe("desktop");
    expect(visitDevice(null)).toBe("desktop");
  });
});

describe("isBotAgent", () => {
  it("flags crawlers and previewers, not browsers", () => {
    expect(isBotAgent("facebookexternalhit/1.1")).toBe(true);
    expect(isBotAgent("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBotAgent(null)).toBe(true);
    expect(isBotAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148")).toBe(false);
  });
});
