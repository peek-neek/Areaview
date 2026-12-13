import { auth } from "@clerk/nextjs/server";
import { TRPCError } from "@trpc/server";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { isBillingError } from "@/lib/billing";
import { caller } from "@/trpc/server";
import { createComparisonInput } from "@/trpc/routers/comparison";

export async function GET(request: NextRequest) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn({ returnBackUrl: request.url });

  // Properties C to E come as repeated extra… fields, one of each per
  // property in order (empty when unused), so they line up by position.
  const params = request.nextUrl.searchParams;
  const column = (name: string) => params.getAll(name);
  const extras = column("extraAddress").map((address, i) => ({
    address,
    placeId: column("extraPlaceId")[i] || undefined,
    sessionToken: column("extraSessionToken")[i] || undefined,
    reportId: column("extraReportId")[i] || undefined,
  }));
  const parsed = createComparisonInput.safeParse({
    ...Object.fromEntries(params),
    extras,
  });
  if (!parsed.success) redirect("/dashboard");

  let comparison: { id: string; existing: boolean };
  try {
    comparison = await caller.comparison.create(parsed.data);
  } catch (error) {
    // No plan, or not enough reports left for both properties: back to the
    // dashboard, which explains why and offers the fix.
    if (error instanceof TRPCError && isBillingError(error.message)) {
      redirect(`/dashboard?billing=${error.message}`);
    }
    // The same property twice (the form stops this first).
    if (error instanceof TRPCError && error.code === "BAD_REQUEST") {
      redirect("/dashboard");
    }
    throw error;
  }
  // The same homes as one they already compare: open that one, and say so.
  redirect(
    `/compare/${comparison.id}${comparison.existing ? "?existing=1" : ""}`,
  );
}
