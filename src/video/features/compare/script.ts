// The Compare feature film's narration, one entry per scene, in play order.
// `npm run feature:voiceover -- compare` records each line and writes the
// word timings to vo.json. Change a line here, then re-run it.

export const SCRIPT = [
  {
    id: "hook",
    vo: "Your buyer loves two homes. So which one actually wins?",
  },
  {
    id: "pick",
    vo: "Switch to Compare. Type two new addresses, or choose Existing and pick analyses you've already run. Or mix one of each. Existing ones are free, and instant.",
  },
  {
    id: "reveal",
    vo: "Instantly, they're side by side, and every row crowns the better home. Flip to amenities, or commute. Every tab, head to head.",
  },
  {
    id: "tally",
    vo: "Willow Harbour leads on five of seven. Now your advice comes with proof.",
  },
  {
    id: "cta",
    vo: "Areaview Compare. Free with the analyses you already have.",
  },
] as const;

export type SceneId = (typeof SCRIPT)[number]["id"];

/**
 * How the music bed follows the film (scene ids): a filtered build under the
 * hook, the groove from `drop` with an impact on it, a lighter bar under
 * `lift`, and the resolve on `resolve`.
 */
export const MUSIC = { drop: "pick", impact: "reveal", lift: "tally", resolve: "cta" } as const;
