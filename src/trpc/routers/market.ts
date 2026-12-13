import { z } from "zod";
import { isProvince } from "@/lib/finance/provinces";
import { marketAreaFor } from "@/lib/housing-market";
import { getAreaMarket } from "@/server/housing-market";
import { baseProcedure, createTRPCRouter } from "../init";

const code = z.string().max(10).nullish();

export const marketRouter = createTRPCRouter({
  /**
   * New-home prices and housing starts for a home's metro (or its province),
   * from Statistics Canada. Public figures, cached for days on the server.
   */
  forPlace: baseProcedure
    .input(z.object({ cmaUid: code, cmaPuid: code, province: z.string().max(2).nullish() }))
    .query(({ input }) =>
      getAreaMarket(
        marketAreaFor(input),
        isProvince(input.province) ? input.province : null,
      ),
    ),
});
