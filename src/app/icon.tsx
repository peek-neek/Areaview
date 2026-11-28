import { ImageResponse } from "next/og";
import { AREAVIEW } from "@/lib/branding";
import { Mark } from "@/lib/brand-image";

// Favicon and the web manifest's icons, all from the one mark.
// URLs: /icon/48, /icon/192, /icon/512.
const SIZES = [48, 192, 512] as const;

export function generateImageMetadata() {
  return SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const size = Number(await id);
  return new ImageResponse(
    // Transparent, like the site logo. The manifest's maskable icon needs a
    // background and margin; tab-sized icons a heavier stroke.
    size === 512 ? (
      <Mark size={size} scale={0.64} background={AREAVIEW.colors.paper} />
    ) : (
      <Mark size={size} stroke={size <= 48 ? 2 : undefined} />
    ),
    { width: size, height: size },
  );
}
