// The Chat feature film's narration, one entry per scene, in play order.
// `npm run feature:voiceover -- chat` records each line and writes the word
// timings to vo.json. Change a line here, then re-run it.

export const SCRIPT = [
  {
    id: "hook",
    vo: "Nine PM. Your client has questions. A lot of questions.",
  },
  {
    id: "ask",
    vo: "Open Chat on the analysis, and just ask. How long is the drive to work at rush hour? Chat maps the route with Google Maps, in seconds.",
  },
  {
    id: "more",
    vo: "Is there a Costco nearby? What are the property taxes? Every answer tells you where it came from.",
  },
  {
    id: "reply",
    vo: "Then have it write your reply. Copy it, send it, done.",
  },
  {
    id: "cta",
    vo: "Areaview Chat. Every answer, one question away.",
  },
] as const;

export type SceneId = (typeof SCRIPT)[number]["id"];

/** How the music bed follows the film (see scripts/feature-video/music.mts). */
export const MUSIC = { drop: "ask", impact: "more", lift: "reply", resolve: "cta", transpose: 2 } as const;
