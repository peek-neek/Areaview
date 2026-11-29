"use client";

import { ArrowLeftRightIcon } from "lucide-react";
import { cn } from "cn";
import { Frame, MODES, ModeSwitch, Rolling, SampleTag, useAutoCycle } from "../shared";
import { SAMPLE_COMPARE } from "../sample";

const price = (n: number) =>
  n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });

export function CompareVisual() {
  const { ref, index, select } = useAutoCycle(MODES.length, 3400);
  const mode = MODES[index];

  return (
    <div ref={ref}>
      <Frame
        title={
          <span className="flex items-center gap-2">
            <ArrowLeftRightIcon aria-hidden className="size-4 text-primary" />
            Compare two homes
          </span>
        }
        action={<ModeSwitch mode={mode} onChange={(m) => select(MODES.indexOf(m))} />}
      >
        <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)] text-sm">
          {/* Header row: the two homes */}
          <div className="border-b p-4" />
          {SAMPLE_COMPARE.homes.map((home, i) => (
            <div key={home.street} className={cn("border-b p-4", i === 0 && "border-x")}>
              <p className="text-[10px] font-semibold tracking-wider text-primary uppercase">
                Home {i === 0 ? "A" : "B"}
              </p>
              <p className="mt-1 leading-tight font-semibold">{home.street}</p>
              <p className="mt-0.5 text-xs text-foreground/55 tabular-nums">{price(home.price)}</p>
            </div>
          ))}

          {/* One row per fact; the better side is marked */}
          {SAMPLE_COMPARE.rows.map((row) => {
            const [a, b] = row.values[mode];
            const best = a === b ? -1 : (row.better === "low" ? a < b : a > b) ? 0 : 1;
            return [
              <div key={`${row.label}-l`} className="border-b px-4 py-3 text-foreground/65">
                {row.label}
              </div>,
              ...[a, b].map((value, i) => (
                <div
                  key={`${row.label}-${i}`}
                  className={cn(
                    "flex items-baseline gap-1 border-b px-4 py-3",
                    i === 0 && "border-x",
                    best === i && "bg-primary/5",
                  )}
                >
                  <Rolling
                    value={row.unit === "/ 5" ? value.toFixed(1) : value}
                    className={cn("font-semibold", best === i && "text-primary")}
                  />
                  <span className="text-xs text-foreground/50">{row.unit}</span>
                </div>
              )),
            ];
          })}
        </div>
        <p className="px-4 py-3 text-xs text-foreground/55">
          Plus selling points side by side, and a chat that knows both homes.
        </p>
      </Frame>
      <SampleTag className="mt-3" />
    </div>
  );
}
