// The how-to film's narration, one entry per scene, in play order.
// `npm run howto:voiceover` reads this, records each line with TTS and
// writes the timings to vo.json. Change a line here, then re-run it.

export const SCRIPT = [
  {
    id: "hook",
    vo: "One address. A few minutes. Everything you need to win the listing. Here's how it works.",
  },
  {
    id: "create",
    vo: "Start on your dashboard. Type the address, pick it from the list, and press enter. Areaview builds every section while you get on with your day.",
  },
  {
    id: "travel",
    vo: "When it's ready, the summary sits up top. The home, its score, and everything within a fifteen-minute walk. Switch from walk to car, and every time in the analysis updates.",
  },
  {
    id: "tabs",
    vo: "Each tab answers one question. Marketing, Playbook, Amenities, Schools, Safety, and more. Just click to explore.",
  },
  {
    id: "rewrite",
    vo: "Your listing copy is written and ready. Want it shorter, more luxurious, or in French? Click Rewrite. The new version appears underneath, so your original stays safe.",
  },
  {
    id: "chat",
    vo: "Have a question the analysis doesn't answer? Switch to Chat, and just ask. It draws on the analysis, Google Maps, and the web.",
  },
  {
    id: "share",
    vo: "Ready to send it? Click Share. Choose the tabs your client sees, decide who can view, and copy the link.",
  },
  {
    id: "agent",
    vo: "Open Download PDF, and add your details under Agent and broker. Your logo, brokerage, phone and email, saved for every analysis.",
  },
  {
    id: "pdf",
    vo: "Pick the sections you need, choose light or dark, and download. A polished, branded analysis, ready to hand over.",
  },
  {
    id: "compare",
    vo: "Deciding between two homes? Switch the search to Compare, enter both addresses, and see them side by side, tab by tab.",
  },
  {
    id: "cta",
    vo: "That's Areaview. Your first analysis is free, at areaview dot co.",
  },
] as const;

export type SceneId = (typeof SCRIPT)[number]["id"];
