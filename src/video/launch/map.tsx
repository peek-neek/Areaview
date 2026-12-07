import type { ReactNode } from "react";
import { alpha, C, io, pop, useLocal } from "./kit";

// A stylized, fixed street map (lake to the south, like Oakville on Lake
// Ontario) drawn in SVG: crisp at any scale and identical on every render.

export const MAP_W = 1000;
export const MAP_H = 760;
export const HOME = { x: 500, y: 400 };

const MAJOR = [
  "M -20 300 C 250 290, 600 320, 1020 280",
  "M -20 520 C 300 540, 700 500, 1020 530",
  "M 330 -20 C 340 250, 310 500, 320 780",
  "M 690 -20 C 680 260, 720 520, 700 780",
];
const MINOR: string[] = [];
for (let y = 60; y < 700; y += 70) MINOR.push(`M -20 ${y + (y % 3) * 6} L 1020 ${y - 10 + (y % 4) * 5}`);
for (let x = 40; x < 1000; x += 78) MINOR.push(`M ${x} -20 L ${x + 18} 780`);

export type MapPin = { x: number; y: number; color: string; at: number; size?: number };
export type MapRoute = { d: string; color: string; at: number; dur?: number; width?: number };

export function StylizedMap({
  pins = [],
  routes = [],
  homeAt = 0,
  zoom = [1, 1.08],
  overlay,
  children,
}: {
  pins?: MapPin[];
  routes?: MapRoute[];
  homeAt?: number;
  /** Scale at the scene's start and end (a slow push-in). */
  zoom?: [number, number];
  /** Extra SVG drawn in map coordinates (MAP_W × MAP_H), above the pins. */
  overlay?: ReactNode;
  children?: ReactNode;
}) {
  const { frame, dur } = useLocal();
  const scale = io(frame, 0, dur, zoom[0], zoom[1], (t) => t);
  const home = pop(frame, homeAt, 10);
  const pulse = (frame - homeAt) % 45;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#f1eee8" }}>
      <svg
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        preserveAspectRatio="xMidYMid slice"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", scale: String(scale), transformOrigin: `${(HOME.x / MAP_W) * 100}% ${(HOME.y / MAP_H) * 100}%` }}
      >
        {/* Lake and parks */}
        <path d="M -20 640 C 200 610, 420 660, 600 630 S 900 600, 1020 625 L 1020 800 L -20 800 Z" fill="#cfe2ef" />
        <path d="M 120 120 h 150 a 16 16 0 0 1 16 16 v 90 a 16 16 0 0 1 -16 16 h -150 a 16 16 0 0 1 -16 -16 v -90 a 16 16 0 0 1 16 -16 z" fill="#d6e8cf" />
        <path d="M 760 360 h 170 a 18 18 0 0 1 18 18 v 80 a 18 18 0 0 1 -18 18 h -170 a 18 18 0 0 1 -18 -18 v -80 a 18 18 0 0 1 18 -18 z" fill="#d6e8cf" />
        <path d="M 380 560 h 120 a 14 14 0 0 1 14 14 v 40 a 14 14 0 0 1 -14 14 h -120 a 14 14 0 0 1 -14 -14 v -40 a 14 14 0 0 1 14 -14 z" fill="#d6e8cf" />
        {/* Streets */}
        {MINOR.map((d) => (
          <path key={d} d={d} stroke="#ffffff" strokeWidth={7} fill="none" opacity={0.9} />
        ))}
        {MAJOR.map((d) => (
          <g key={d}>
            <path d={d} stroke="#e4ddd2" strokeWidth={22} fill="none" />
            <path d={d} stroke="#ffffff" strokeWidth={16} fill="none" />
          </g>
        ))}
        {/* Routes */}
        {routes.map((r) => {
          const p = io(frame, r.at, r.at + (r.dur ?? 40));
          return (
            <g key={r.d}>
              <path d={r.d} stroke="#fff" strokeWidth={(r.width ?? 9) + 6} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
              <path d={r.d} stroke={r.color} strokeWidth={r.width ?? 9} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
            </g>
          );
        })}
        {/* Pins */}
        {pins.map((p, i) => {
          const s = pop(frame, p.at, 11);
          const r = p.size ?? 11;
          return (
            <g key={i} transform={`translate(${p.x} ${p.y}) scale(${s})`}>
              <circle r={r + 6} fill={alpha(p.color, 0.18)} />
              <circle r={r} fill={p.color} stroke="#fff" strokeWidth={3.5} />
            </g>
          );
        })}
        {overlay}
        {/* Home */}
        <g transform={`translate(${HOME.x} ${HOME.y})`}>
          <circle r={20 + pulse * 1.2} fill={C.red} opacity={Math.max(0, 0.3 - pulse / 150) * home} />
          <g transform={`scale(${home})`}>
            <circle r={26} fill={C.red} stroke="#fff" strokeWidth={5} />
            <path d="M -10 -1 L 0 -10 L 10 -1 M -7 -3 V 9 H 7 V -3 M -2.5 9 V 3 H 2.5 V 9" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
      {children}
    </div>
  );
}
