import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AREAVIEW } from "@/lib/branding";

// Pieces for the generated brand images (favicon, apple icon, OG images).
// Satori JSX: inline styles only, and every multi-child <div> is flex.

/**
 * The mark (red pin, ink house) centred in a `size` px square. `scale` is
 * how much of the square it fills; `background` defaults to transparent.
 * A heavier `stroke` keeps it legible at favicon sizes.
 */
export function Mark({
  size,
  scale = 1,
  stroke,
  background,
}: {
  size: number;
  scale?: number;
  stroke?: number;
  background?: string;
}) {
  const inner = Math.round(size * scale);
  const { primary, ink } = AREAVIEW.colors;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        // Satori throws on a style set to undefined, so leave it out.
        ...(background ? { background } : {}),
      }}
    >
      <svg width={inner} height={inner} viewBox="0 0 24 24" fill="none">
        {AREAVIEW.markPaths.map(({ d, tone }) => (
          <path
            key={d}
            d={d}
            stroke={tone === "pin" ? primary : ink}
            strokeWidth={stroke ?? AREAVIEW.markStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
}

// Sync reads on purpose: with Cache Components an async fs call makes the
// image route render per request; sync ones let it prerender at build.

/** Inter 500 and 700 (vendored .woff: Satori can't read woff2). */
export function loadInter() {
  const dir = join(process.cwd(), "src/assets/fonts");
  return [
    { name: "Inter", data: readFileSync(join(dir, "inter-500.woff")), weight: 500 as const, style: "normal" as const },
    { name: "Inter", data: readFileSync(join(dir, "inter-700.woff")), weight: 700 as const, style: "normal" as const },
  ];
}

/** A file under public/ as a data URL, for <img> in an ImageResponse. */
export function publicImage(path: string, type = "image/jpeg") {
  const data = readFileSync(join(process.cwd(), "public", path));
  return `data:${type};base64,${data.toString("base64")}`;
}
