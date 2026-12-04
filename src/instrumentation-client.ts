import { initBotId } from "botid/client/core";

// Vercel BotID: invisible bot checks on the shared-report lead form, so bots
// can't request codes or brute-force them (the routes call checkBotId()).
initBotId({
  protect: [
    { path: "/api/share/*/lead/code", method: "POST" },
    { path: "/api/share/*/lead/verify", method: "POST" },
  ],
});
