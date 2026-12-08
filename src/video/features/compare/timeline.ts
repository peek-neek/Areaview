import { makeTimeline, type VoEntry } from "../timeline";
import { SCRIPT, type SceneId } from "./script";
import VO from "./vo.json";

export { BEAT, BPM, FPS, HEIGHT, VO_LEAD, WIDTH } from "../timeline";
export { MUSIC } from "./script";

export const { SCENES, TOTAL_FRAMES, sceneById, wordFrame, isSpeaking } = makeTimeline<SceneId>("compare", SCRIPT, VO as VoEntry[], {
  hook: 30,
  pick: 12,
  reveal: 24,
  tally: 30,
  cta: 84,
});
