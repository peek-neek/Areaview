import { Audio } from "@remotion/media";
import type { ComponentType } from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { C, fontFamily, Sfx, SQUARE_CLASS, SquareCorners } from "./kit";
import { HookScene, ProblemScene, RevealScene, TabsScene } from "./scenes/intro";
import { MarketingScene, OverviewScene, PlaybookScene, VideoScene } from "./scenes/tabs-a";
import { AmenitiesScene, CommuteScene, SafetyScene, SchoolsScene } from "./scenes/tabs-b";
import { CalculatorsScene, LeadsScene, NeighbourhoodScene, UpsideScene } from "./scenes/tabs-c";
import { ChatScene, CompareScene, CoverageScene, CtaScene, PdfScene, ShareScene } from "./scenes/outro";
import type { SceneId } from "./script";
import { isSpeaking, SCENES, VO_LEAD } from "./timeline";

export const SCENE_COMPONENTS: Record<SceneId, ComponentType> = {
  hook: HookScene,
  problem: ProblemScene,
  reveal: RevealScene,
  tabs: TabsScene,
  overview: OverviewScene,
  marketing: MarketingScene,
  playbook: PlaybookScene,
  video: VideoScene,
  amenities: AmenitiesScene,
  commute: CommuteScene,
  schools: SchoolsScene,
  safety: SafetyScene,
  neighbourhood: NeighbourhoodScene,
  upside: UpsideScene,
  calculators: CalculatorsScene,
  share: ShareScene,
  leads: LeadsScene,
  pdf: PdfScene,
  compare: CompareScene,
  chat: ChatScene,
  coverage: CoverageScene,
  cta: CtaScene,
};

/** Music sits under the narration and lifts in the gaps. */
function musicVolume(frame: number) {
  let speaking = 0;
  for (let d = -8; d <= 8; d += 2) speaking += isSpeaking(frame + d) ? 1 : 0;
  const s = speaking / 9;
  return 0.42 - s * 0.26;
}

// Scenes that start on a musical hit (the drops) don't need a whoosh.
const NO_WHOOSH = new Set<SceneId>(["hook", "reveal", "leads", "cta"]);

/** Areaview's launch film: every report tab, sharing, leads and more. */
export function LaunchVideo() {
  return (
    <AbsoluteFill className={SQUARE_CLASS} style={{ fontFamily, background: C.paper, color: C.ink }}>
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
          <Audio src={staticFile(`vo/${s.id}.mp3`)} />
        </Sequence>
      ))}
      {SCENES.filter((s) => !NO_WHOOSH.has(s.id)).map((s) => (
        <Sequence key={`cut-${s.id}`} from={s.from - 4} layout="none" name={`cut ${s.id}`}>
          <Sfx at={0} name="whoosh" volume={0.22} />
        </Sequence>
      ))}
      <Audio src={staticFile("music.mp3")} volume={musicVolume} />
    </AbsoluteFill>
  );
}
