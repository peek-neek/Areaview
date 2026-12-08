import { ImageResponse } from "next/og";
import { site } from "@/components/globals/homepage/content";
import { loadInter, Mark, publicImage } from "@/lib/brand-image";
import { AREAVIEW } from "@/lib/branding";

// The link preview for every page that doesn't set its own (the homepage,
// share links, sign-in). Prerendered at build time.
export const alt = `${site.name}: is this property worth your time? Analysis for any Canadian address`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const { primary, paper, ink } = AREAVIEW.colors;

export default function OpengraphImage() {
  const fonts = loadInter();
  const photo = publicImage("images/hero-home.jpg");

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: paper, fontFamily: "Inter" }}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 64px 56px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark size={56} stroke={1.75} />
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-0.03em", color: ink }}>
            {site.name}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-0.035em",
              color: ink,
            }}
          >
            <div style={{ display: "flex" }}>Is this property</div>
            <div style={{ display: "flex", color: primary }}>worth your time?</div>
          </div>
          <div style={{ fontSize: 28, fontWeight: 500, lineHeight: 1.35, color: "#57534e" }}>
            Type any Canadian address. Get the neighbourhood research, listing
            copy and a branded PDF in minutes.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, fontWeight: 500, color: "#78716c" }}>
          <div style={{ width: 12, height: 12, background: primary }} />
          Built for Canadian real estate agents
        </div>
      </div>

      <img
        src={photo}
        alt=""
        width={440}
        height={630}
        style={{ width: 440, height: 630, objectFit: "cover" }}
      />
    </div>,
    { ...size, fonts },
  );
}
