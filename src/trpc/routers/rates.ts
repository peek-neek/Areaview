import { getBocRates } from "@/server/boc-rates";
import { baseProcedure, createTRPCRouter } from "../init";

export const ratesRouter = createTRPCRouter({
  /** Bank of Canada rates today (cached for hours on the server). Null if unreachable. */
  current: baseProcedure.query(() => getBocRates()),
});
