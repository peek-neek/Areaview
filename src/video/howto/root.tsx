import { Composition, Folder } from "remotion";
import { HowtoVideo, SCENE_COMPONENTS } from "./howto-video";
import { FPS, HEIGHT, SCENES, TOTAL_FRAMES, WIDTH } from "./timeline";

// Studio/CLI entry for the how-to film (shares launch-video/public with the
// launch film for its sound effects). Each scene is also a composition of
// its own, for previewing one at a time.
export function HowtoRoot() {
  return (
    <>
      <Composition id="AreaviewHowto" component={HowtoVideo} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={TOTAL_FRAMES} />
      <Folder name="Scenes">
        {SCENES.map((s) => (
          <Composition key={s.id} id={`scene-${s.id}`} component={SCENE_COMPONENTS[s.id]} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={s.durationInFrames} />
        ))}
      </Folder>
    </>
  );
}
