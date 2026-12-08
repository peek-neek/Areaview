import type { ComponentType } from "react";
import { FeatureFilm } from "../film";
import { AskScene, CtaScene, HookScene, MoreScene, ReplyScene } from "./scenes";
import type { SceneId } from "./script";
import { isSpeaking, SCENES } from "./timeline";

export const SCENE_COMPONENTS: Record<SceneId, ComponentType> = {
  hook: HookScene,
  ask: AskScene,
  more: MoreScene,
  reply: ReplyScene,
  cta: CtaScene,
};

/** Areaview Chat: the client's questions, answered with sources, and the reply written. */
export function ChatFilm() {
  return <FeatureFilm feature="chat" scenes={SCENES} components={SCENE_COMPONENTS} isSpeaking={isSpeaking} />;
}
