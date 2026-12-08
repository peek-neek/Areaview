// The Share & Leads film's narration, one entry per scene, in play order.
// `npm run feature:voiceover -- share` records each line and writes the word
// timings to vo.json. Change a line here, then re-run it.

export const SCRIPT = [
  {
    id: "hook",
    vo: "Twelve hundred people viewed your listing this week. You can't name a single one.",
  },
  {
    id: "share",
    vo: "Let's change that. Click Share, choose what buyers see, and copy one link. Your private notes and chat stay with you.",
  },
  {
    id: "post",
    vo: "Put it on your website, your MLS listing, or realtor.ca. Every buyer browsing your listing is one click from your analysis.",
  },
  {
    id: "free",
    vo: "The overview and calculators are free. The calculators start with this home's price, so buyers can run their own numbers.",
  },
  {
    id: "tease",
    vo: "So why does amenities score four point six out of five? Every section shows its score. The reason stays locked.",
  },
  {
    id: "unlock",
    vo: "To unlock it, they confirm their phone or email with a one-time code. So no fake numbers, and no fake emails.",
  },
  {
    id: "inbox",
    vo: "You get an email the moment they're in. Every verified lead lands in your Leads tab, ready for follow-up.",
  },
  {
    id: "cta",
    vo: "Areaview Share and Leads. Turn listing views into real buyers.",
  },
] as const;

export type SceneId = (typeof SCRIPT)[number]["id"];

/** How the music bed follows the film (see scripts/feature-video/music.mts). */
export const MUSIC = { drop: "share", impact: "tease", lift: "inbox", resolve: "cta", transpose: 3 } as const;
