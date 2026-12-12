import { clientIp, fail, json } from "@/server/lead-http";
import { createRateLimiter } from "@/server/rate-limit";
import { recordVisitPing } from "@/server/share-visits";

const limiter = createRateLimiter("share-visit-ping", [
  { limit: 60, windowMs: 60_000 },
  { limit: 1_000, windowMs: 3_600_000 },
]);

/**
 * The tracker's updates for a visit (time on screen, tabs, taps). Sent with
 * navigator.sendBeacon when the page is hidden, so the body is plain text.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/share/[token]/visit/[visitId]">,
) {
  if (!limiter.check(clientIp(request) ?? "unknown").success) {
    return fail(429, "Too many requests.", "rate_limited");
  }
  const { token, visitId } = await params;
  let body: unknown = null;
  try {
    body = JSON.parse((await request.text()).slice(0, 4_000));
  } catch {
    return fail(400, "Invalid body.", "invalid");
  }
  try {
    const ok = await recordVisitPing({ token, visitId, body });
    return ok ? json({ ok: true }) : fail(404, "Visit not found.", "not_found");
  } catch (error) {
    console.error("[share-visits] ping failed", error);
    return fail(500, "Something went wrong.", "error");
  }
}
