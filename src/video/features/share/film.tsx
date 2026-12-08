import type { ComponentType } from "react";
import { FeatureFilm } from "../film";
import { CtaScene, FreeScene, HookScene, InboxScene, PostScene, ShareScene, TeaseScene, UnlockScene } from "./scenes";
import type { SceneId } from "./script";
import { isSpeaking, SCENES } from "./timeline";

export const SCENE_COMPONENTS: Record<SceneId, ComponentType> = {
  hook: HookScene,
  share: ShareScene,
  post: PostScene,
  free: FreeScene,
  tease: TeaseScene,
  unlock: UnlockScene,
  inbox: InboxScene,
  cta: CtaScene,
};

/** Areaview Share & Leads: one link on your listing, the overview free, the rest behind a one-time code, and every verified buyer in your Leads tab. */
export function ShareFilm() {
  return <FeatureFilm feature="share" scenes={SCENES} components={SCENE_COMPONENTS} isSpeaking={isSpeaking} />;
}
