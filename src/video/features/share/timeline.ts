import { makeTimeline, type VoEntry } from "../timeline";
import { SCRIPT, type SceneId } from "./script";
import VO from "./vo.json";

export { BEAT, BPM, FPS, HEIGHT, VO_LEAD, WIDTH } from "../timeline";
export { MUSIC } from "./script";

export const { SCENES, TOTAL_FRAMES, sceneById, wordFrame, isSpeaking } = makeTimeline<SceneId>("share", SCRIPT, VO as VoEntry[], {
  hook: 36,
  share: 30,
  post: 30,
  free: 40,
  tease: 30,
  unlock: 76,
  inbox: 60,
  cta: 84,
});
