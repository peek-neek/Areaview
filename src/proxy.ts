import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { PARTNER_CODE, PARTNER_COOKIE } from "@/lib/billing";
import { addShareToken, isShareToken, SHARE_COOKIE } from "@/lib/report-share";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/reports(.*)",
  "/compare(.*)",
  "/calculators(.*)",
  "/analytics(.*)",
  "/billing(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  // Signed-in agents work from the dashboard; the homepage is for visitors.
  if (req.nextUrl.pathname === "/") {
    const { userId } = await auth();
    if (userId) return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  if (isProtectedRoute(req)) await auth.protect();

  // A partner link (?ref=CODE): remember the code for 60 days, so Checkout
  // can apply that partner's promotion code instead of the welcome
  // discount. Checkout looks the code up in Stripe; the cookie alone grants
  // nothing.
  const ref = req.nextUrl.searchParams.get("ref");
  const partnerCookie =
    ref && PARTNER_CODE.test(ref)
      ? ([PARTNER_COOKIE, ref.toUpperCase(), {
          httpOnly: true,
          sameSite: "lax" as const,
          secure: req.nextUrl.protocol === "https:",
          path: "/",
          maxAge: 60 * 60 * 24 * 60,
        }] as const)
      : null;

  // A share link: remember its token, so the shared page's photos, maps and
  // voiceover (same routes as the owner's page) can be loaded. Each of those
  // requests checks the share again; the cookie alone grants nothing.
  const share = /^\/share\/([^/]+)\/?$/.exec(req.nextUrl.pathname)?.[1];
  if (share && isShareToken(share)) {
    const res = NextResponse.next();
    res.cookies.set(SHARE_COOKIE, addShareToken(req.cookies.get(SHARE_COOKIE)?.value, share), {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    if (partnerCookie) res.cookies.set(...partnerCookie);
    return res;
  }
  if (partnerCookie) {
    const res = NextResponse.next();
    res.cookies.set(...partnerCookie);
    return res;
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
