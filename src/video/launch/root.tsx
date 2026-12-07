import { Composition, Folder } from "remotion";
import { LaunchVideo, SCENE_COMPONENTS } from "./launch-video";
import { FPS, HEIGHT, SCENES, TOTAL_FRAMES, WIDTH } from "./timeline";

// Studio/CLI entry for the launch film (separate from the app's map video
// so its assets never ship in the Trigger.dev bundle). Each scene is also a
// composition of its own, for previewing one at a time.
export function LaunchRoot() {
  return (
    <>
      <Composition id="AreaviewLaunch" component={LaunchVideo} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={TOTAL_FRAMES} />
      <Folder name="Scenes">
        {SCENES.map((s) => (
          <Composition key={s.id} id={`scene-${s.id}`} component={SCENE_COMPONENTS[s.id]} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={s.durationInFrames} />
        ))}
      </Folder>
    </>
  );
}
