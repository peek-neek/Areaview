import { Audio } from "@remotion/media";
import type { ComponentType } from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Sfx } from "../../launch/kit";
import { AddressShot, AskShot, CompareShot, IntroShot, LeadsShot, LogoShot, MontageShot, RevealShot, SectionsShot, ShareShot, StopShot, TabsShot, UnlockShot, VerbsShot } from "./shots";
import { bar, SCENES, shotAt, type ShotId } from "./timeline";
import { PAPER } from "./ui";

export const SCENE_COMPONENTS: Record<ShotId, ComponentType> = {
  intro: IntroShot,
  address: AddressShot,
  sections: SectionsShot,
  reveal: RevealShot,
  tabs: TabsShot,
  wheel: VerbsShot,
  compare: CompareShot,
  ask: AskShot,
  share: ShareShot,
  unlock: UnlockShot,
  leads: LeadsShot,
  montage: MontageShot,
  stop: StopShot,
  logo: LogoShot,
};

/**
 * Areaview's brand film: no narration, the music sets every cut. A few UI
 * sounds sit under it, quietly, where something is pressed or arrives.
 */
export function BrandFilm() {
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {SCENES.map((s) => {
        const Shot = SCENE_COMPONENTS[s.id];
        return (
          <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.durationInFrames} premountFor={30}>
            <Shot />
          </Sequence>
        );
      })}
      <Sfx at={bar(6, 7)} name="mouse-click" volume={0.22} />
      <Sfx at={bar(18, 3.4)} name="mouse-click" volume={0.18} />
      {/* The share shot's clicks come with its cursor. */}
      <Sfx at={shotAt("leads") + 2} name="snapchat-notification" volume={0.16} />
      <Sfx at={shotAt("unlock") + 60} name="ding" volume={0.12} />
      <Audio src={staticFile("features/brand/music.mp3")} volume={0.92} />
    </AbsoluteFill>
  );
}
