/**
 * Google Places photos of nearby places are no longer shown: Google bills
 * every photo, again for each viewer, so places show their category icon.
 * Kept so links from older pages get a clean 404, never a billed request.
 */
export function GET() {
  return new Response("Not found", { status: 404 });
}
