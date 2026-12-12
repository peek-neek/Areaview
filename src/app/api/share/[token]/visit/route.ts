import { isBotAgent } from "@/lib/share-visits";
import { clientIp, fail, json } from "@/server/lead-http";
import { createRateLimiter } from "@/server/rate-limit";
import { startVisit } from "@/server/share-visits";

const limiter = createRateLimiter("share-visit", [
  { limit: 30, windowMs: 60_000 },
  { limit: 300, windowMs: 3_600_000 },
]);

/**
 * The shared page's tracker, when it opens: starts (or continues) this
 * visitor's visit and returns its id. Visits feed the agent's analytics.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/share/[token]/visit">,
) {
  const userAgent = request.headers.get("user-agent");
  if (isBotAgent(userAgent)) return json({ visitId: null });
  if (!limiter.check(clientIp(request) ?? "unknown").success) {
    return fail(429, "Too many requests.", "rate_limited");
  }
  const { token } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 500) : null);
  try {
    const visitId = await startVisit({
      token,
      referrer: str(body?.referrer),
      tag: str(body?.tag),
      tab: body?.tab,
      userAgent,
      ownHost: new URL(request.url).hostname,
    });
    return json({ visitId });
  } catch (error) {
    console.error("[share-visits] start failed", error);
    return json({ visitId: null });
  }
}
