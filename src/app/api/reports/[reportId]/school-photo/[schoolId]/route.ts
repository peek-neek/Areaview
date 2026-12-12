/**
 * Street View photos of schools are no longer shown: Google bills every
 * image, again for each viewer, so schools show their icon. Kept so links
 * from older pages get a clean 404, never a billed request.
 */
export function GET() {
  return new Response("Not found", { status: 404 });
}
