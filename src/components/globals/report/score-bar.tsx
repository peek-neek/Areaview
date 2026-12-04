import { MARKET_LEVELS } from "@/lib/market-score";

/**
 * Five segments filled to the score, coloured like the market score.
 * Comparison tiles use it too (the A/B chip carries the side's colour).
 */
export function ScoreBar({ score }: { score: number }) {
  const color =
    MARKET_LEVELS[
      Math.min(5, Math.max(1, Math.round(score))) as 1 | 2 | 3 | 4 | 5
    ].color;
  return (
    <span className="grid h-1.5 grid-cols-5 gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, score - (i - 1)));
        return (
          <span key={i} className="bg-muted">
            <span
              className="block h-full origin-left transition-[transform,background-color] duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `scaleX(${fill})`, backgroundColor: color }}
            />
          </span>
        );
      })}
    </span>
  );
}
