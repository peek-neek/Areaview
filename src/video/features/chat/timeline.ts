import { makeTimeline, type VoEntry } from "../timeline";
import { SCRIPT, type SceneId } from "./script";
import VO from "./vo.json";

export { BEAT, BPM, FPS, HEIGHT, VO_LEAD, WIDTH } from "../timeline";
export { MUSIC } from "./script";

export const { SCENES, TOTAL_FRAMES, sceneById, wordFrame, isSpeaking } = makeTimeline<SceneId>("chat", SCRIPT, VO as VoEntry[], {
  hook: 36,
  ask: 30,
  more: 60,
  reply: 110,
  cta: 84,
});
