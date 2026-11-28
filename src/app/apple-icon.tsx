import { ImageResponse } from "next/og";
import { Mark } from "@/lib/brand-image";
import { AREAVIEW } from "@/lib/branding";

// Home screen icon: opaque (iOS fills transparency with black) and with a
// margin, since iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<Mark size={180} scale={0.64} background={AREAVIEW.colors.paper} />, size);
}
