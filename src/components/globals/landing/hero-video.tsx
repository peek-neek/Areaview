import { FilmPlayer } from "./film-player";

// The launch film in the hero, 16:9 on every screen: the homepage cut, less
// its logo scenes (npm run homepage:videos; source: npm run launch:render).

export function HeroVideo() {
  return (
    <FilmPlayer
      src="/videos/homepage/areaview-launch.mp4"
      poster="/videos/homepage/areaview-launch-poster.jpg"
      label="Areaview in one minute: type an address, get the full neighbourhood analysis"
      posterAt={3}
      priority
      sound
    />
  );
}
