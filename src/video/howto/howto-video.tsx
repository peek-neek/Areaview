import { Audio } from "@remotion/media";
import type { ComponentType } from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { CompareScene } from "./compare";
import { AgentScene, PdfScene, ShareScene } from "./deliver";
import { CreateScene, CtaScene, HookScene } from "./intro";
import { ChatScene, RewriteScene, TabsScene, TravelScene } from "./report";
import type { SceneId } from "./script";
import { isSpeaking, SCENES, VO_LEAD } from "./timeline";
import { SQUARE_CLASS, SquareCorners } from "../launch/kit";
import { fontFamily, Sfx, T } from "./ui";

export const SCENE_COMPONENTS: Record<SceneId, ComponentType> = {
  hook: HookScene,
  create: CreateScene,
  travel: TravelScene,
  tabs: TabsScene,
  rewrite: RewriteScene,
  chat: ChatScene,
  share: ShareScene,
  agent: AgentScene,
  pdf: PdfScene,
  compare: CompareScene,
  cta: CtaScene,
};

/** A soft bed under the narration that lifts a little in the gaps. */
function musicVolume(frame: number) {
  let speaking = 0;
  for (let d = -10; d <= 10; d += 2) speaking += isSpeaking(frame + d) ? 1 : 0;
  const s = speaking / 11;
  const fadeIn = Math.min(1, frame / 20);
  return (0.34 - s * 0.18) * fadeIn;
}

/** Areaview's how-to film: from an address to a shared, branded report. */
export function HowtoVideo() {
  return (
    <AbsoluteFill className={SQUARE_CLASS} style={{ fontFamily, background: T.bg, color: T.ink }}>
      <SquareCorners />
      {SCENES.map((s) => {
        const Scene = SCENE_COMPONENTS[s.id];
        return (
          <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.durationInFrames} premountFor={30}>
            <Scene />
          </Sequence>
        );
      })}
      {SCENES.map((s) => (
        <Sequence key={`vo-${s.id}`} name={`vo ${s.id}`} from={s.from + VO_LEAD} layout="none">
          <Audio src={staticFile(`howto/vo/${s.id}.mp3`)} />
        </Sequence>
      ))}
      {SCENES.slice(1).map((s) => (
        <Sequence key={`cut-${s.id}`} from={s.from - 5} layout="none" name={`cut ${s.id}`}>
          <Sfx at={0} name="whoosh" volume={0.12} />
        </Sequence>
      ))}
      <Audio src={staticFile("howto/music.mp3")} volume={musicVolume} />
    </AbsoluteFill>
  );
}
