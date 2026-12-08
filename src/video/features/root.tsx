import type { ComponentType } from "react";
import { Composition, Folder, Still } from "remotion";
import { ChatFilm, SCENE_COMPONENTS as CHAT_SCENES } from "./chat/film";
import * as chat from "./chat/timeline";
import { CompareFilm, SCENE_COMPONENTS as COMPARE_SCENES } from "./compare/film";
import * as compare from "./compare/timeline";
import { SCENE_COMPONENTS as SHARE_SCENES, ShareFilm } from "./share/film";
import * as share from "./share/timeline";
import { BrandFilm, SCENE_COMPONENTS as BRAND_SHOTS } from "./brand/film";
import * as brand from "./brand/timeline";
import { Thumbnail, type ThumbnailProps } from "./brand/thumbnail";
import { FPS, HEIGHT, WIDTH, type TimelineScene } from "./timeline";

// Studio/CLI entry for the single-feature films (they share
// launch-video/public with the launch and how-to films). Each scene is also
// a composition of its own, for previewing one at a time.
// `vertical`: also a 1080×1920 cut for phones (the film lays itself out for it).
const FILMS: { name: string; key: string; id: string; vertical?: string; film: ComponentType; frames: number; scenes: TimelineScene<string>[]; components: Record<string, ComponentType> }[] = [
  { name: "Compare", key: "compare", id: "AreaviewCompare", film: CompareFilm, frames: compare.TOTAL_FRAMES, scenes: compare.SCENES, components: COMPARE_SCENES },
  { name: "Chat", key: "chat", id: "AreaviewChat", film: ChatFilm, frames: chat.TOTAL_FRAMES, scenes: chat.SCENES, components: CHAT_SCENES },
  { name: "Brand", key: "brand", id: "AreaviewBrand", vertical: "AreaviewBrandVertical", film: BrandFilm, frames: brand.TOTAL_FRAMES, scenes: brand.SCENES, components: BRAND_SHOTS },
  { name: "Share & Leads", key: "share", id: "AreaviewShareLeads", film: ShareFilm, frames: share.TOTAL_FRAMES, scenes: share.SCENES, components: SHARE_SCENES },
];

export function FeaturesRoot() {
  return (
    <>
      {FILMS.map((f) => (
        <Folder key={f.key} name={f.key}>
          <Composition id={f.id} component={f.film} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={f.frames} />
          {f.vertical && <Composition id={f.vertical} component={f.film} width={HEIGHT} height={WIDTH} fps={FPS} durationInFrames={f.frames} />}
          {f.scenes.map((s) => (
            <Composition key={s.id} id={`${f.key}-${s.id}`} component={f.components[s.id]} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={s.durationInFrames} />
          ))}
        </Folder>
      ))}
      {/* YouTube thumbnail for the launch video: --props='{"variant":"b"}' for the other one. */}
      <Folder name="youtube">
        <Still id="AreaviewThumbnail" component={Thumbnail} width={1280} height={720} defaultProps={{ variant: "a" } satisfies ThumbnailProps} />
      </Folder>
    </>
  );
}
