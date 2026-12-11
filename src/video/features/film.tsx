import { Audio } from "@remotion/media";
import type { ComponentType } from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { SQUARE_CLASS, SquareCorners } from "../launch/kit";
import { fontFamily, Sfx, T } from "../howto/ui";
import { VO_LEAD, type TimelineScene } from "./timeline";

/**
 * A feature film: its scenes in order, the narration on each, a whoosh at
 * every cut, and the music bed dipping under the narration.
 */
export function FeatureFilm<Id extends string>({ feature, scenes, components, isSpeaking }: { feature: string; scenes: TimelineScene<Id>[]; components: Record<Id, ComponentType>; isSpeaking: (frame: number) => boolean }) {
  const musicVolume = (frame: number) => {
    let speaking = 0;
    for (let d = -8; d <= 8; d += 2) speaking += isSpeaking(frame + d) ? 1 : 0;
    return 0.62 - (speaking / 9) * 0.3;
  };
  return (
    <AbsoluteFill className={SQUARE_CLASS} style={{ fontFamily, background: T.bg, color: T.ink }}>
      <SquareCorners />
      {scenes.map((s) => {
        const Scene: ComponentType = components[s.id];
        return (
          <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.durationInFrames} premountFor={30}>
            <Scene />
          </Sequence>
        );
      })}
      {scenes.map((s) => (
        <Sequence key={`vo-${s.id}`} name={`vo ${s.id}`} from={s.from + VO_LEAD} layout="none">
          <Audio src={staticFile(`features/${feature}/vo/${s.id}.mp3`)} />
        </Sequence>
      ))}
      {scenes.slice(1).map((s) => (
        <Sequence key={`cut-${s.id}`} from={s.from - 5} layout="none" name={`cut ${s.id}`}>
          <Sfx at={0} name="whoosh" volume={0.16} />
        </Sequence>
      ))}
      <Audio src={staticFile(`features/${feature}/music.mp3`)} volume={musicVolume} />
    </AbsoluteFill>
  );
}
