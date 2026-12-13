import { z } from "zod";
import { getCatchments } from "@/server/school-catchments";
import { baseProcedure, createTRPCRouter } from "../init";

/** About a metre: nearby lookups of one home share a cache entry. */
const round = (n: number) => Math.round(n * 1e5) / 1e5;

export const schoolsRouter = createTRPCRouter({
  /**
   * The schools a home is assigned to, from school boards' open attendance
   * boundaries. Public data; empty where no board publishes boundaries.
   */
  catchment: baseProcedure
    .input(z.object({ lat: z.number().min(41).max(84), lng: z.number().min(-142).max(-52) }))
    .query(({ input }) => getCatchments(round(input.lat), round(input.lng))),
});
