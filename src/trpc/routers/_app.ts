import { z } from "zod";
import { baseProcedure, createTRPCRouter, protectedProcedure } from "../init";
import { billingRouter } from "./billing";
import { brandingRouter } from "./branding";
import { comparisonRouter } from "./comparison";
import { marketRouter } from "./market";
import { placesRouter } from "./places";
import { ratesRouter } from "./rates";
import { reportRouter } from "./report";
import { schoolsRouter } from "./schools";
import { shareRouter } from "./share";
import { supportRouter } from "./support";

export const appRouter = createTRPCRouter({
  hello: baseProcedure
    .input(
      z.object({
        text: z.string(),
      }),
    )
    .query((opts) => {
      return {
        greeting: `hello ${opts.input.text}`,
      };
    }),
  me: protectedProcedure.query(({ ctx }) => {
    return { userId: ctx.userId };
  }),
  billing: billingRouter,
  branding: brandingRouter,
  comparison: comparisonRouter,
  market: marketRouter,
  places: placesRouter,
  rates: ratesRouter,
  report: reportRouter,
  schools: schoolsRouter,
  share: shareRouter,
  support: supportRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
