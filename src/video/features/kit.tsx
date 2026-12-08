import type { CSSProperties } from "react";
import { io, pop, useLocal } from "../howto/ui";

/** Words that land on given frames (the narration's), each rising in; `pop` ones spring. */
export function Beat({ words, style }: { words: { w: string; at: number; color?: string; pop?: boolean }[]; style?: CSSProperties }) {
  const { frame } = useLocal();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", columnGap: "0.24em", ...style }}>
      {words.map(({ w, at, color, pop: big }, i) => {
        const p = io(frame, at - 2, at + 10);
        const s = big ? pop(frame, at - 2, 9) : 1;
        return (
          <span key={i} style={{ display: "inline-block", opacity: p, translate: `0 ${(1 - p) * 0.4}em`, filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined, color, scale: big ? String(0.5 + 0.5 * s) : undefined }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}
