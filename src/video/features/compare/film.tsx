import type { ComponentType } from "react";
import { FeatureFilm } from "../film";
import { CtaScene, HookScene, PickScene, RevealScene, TallyScene } from "./scenes";
import type { SceneId } from "./script";
import { isSpeaking, SCENES } from "./timeline";

export const SCENE_COMPONENTS: Record<SceneId, ComponentType> = {
  hook: HookScene,
  pick: PickScene,
  reveal: RevealScene,
  tally: TallyScene,
  cta: CtaScene,
};

/** Areaview Compare: pick two analyses you already have, see the winner. */
export function CompareFilm() {
  return <FeatureFilm feature="compare" scenes={SCENES} components={SCENE_COMPONENTS} isSpeaking={isSpeaking} />;
}
