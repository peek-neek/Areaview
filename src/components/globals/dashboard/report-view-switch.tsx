"use client";

import { FileTextIcon, GitCompareArrowsIcon, MessageSquareIcon } from "lucide-react";
import { AiMark } from "@/components/globals/brand-mark";
import { cn } from "cn";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { startNavigationProgress } from "@/components/globals/top-progress";

type View = "report" | "chat";

const VIEWS = [
  { id: "report", label: "Analysis", icon: FileTextIcon, path: "" },
  { id: "chat", label: "Chat", path: "/chat" },
] as const;

/**
 * Report | Chat switch in the app header, on reports and comparisons.
 * `base` (e.g. `/reports/<id>`) is null in the prerendered shell: it renders
 * identically, just without links yet, so nothing moves or changes when the
 * real one takes over. `kind` picks the Report button's icon (a plain
 * string: server components render this too).
 */
export function ReportViewSwitch({
  active,
  base,
  kind = "report",
}: {
  active: View;
  base: string | null;
  kind?: "report" | "comparison";
}) {
  const ReportIcon = kind === "comparison" ? GitCompareArrowsIcon : FileTextIcon;
  return (
    <ButtonGroup aria-label="Analysis view">
      {VIEWS.map((v) => {
        const current = v.id === active;
        // Icon and name; icon only on phones (the header is tight there),
        // where the name stays for screen readers (same words as shown).
        const label = v.label;
        // dark: variants too: the outline button sets its own dark
        // background, which plain bg-* classes don't override. The current
        // view is underlined, with full-strength text (no fill).
        const className = cn(
          "relative h-8 w-8 gap-1.5 bg-card px-0 text-foreground/60 hover:text-foreground sm:w-auto sm:px-3 dark:border-muted dark:bg-muted dark:hover:bg-accent",
          current && "text-foreground",
        );
        const body = (
          <>
            {v.id === "report" ? (
              <ReportIcon aria-hidden />
            ) : (
              // The AI mark: our pin with a lightning bolt in it.
              // <AiMark className="size-4" />
              <MessageSquareIcon  />
            )}
            <span className="hidden sm:inline">{v.label}</span>
            {current && (
              <span
                aria-hidden
                className="absolute inset-x-1.5 bottom-0 h-0.5 bg-primary"
              />
            )}
          </>
        );
        return base ? (
          <Button
            key={v.id}
            variant="outline"
            size="sm"
            nativeButton={false}
            aria-label={label}
            aria-current={current ? "page" : undefined}
            render={
              <Link
                href={`${base}${v.path}`}
                onNavigate={current ? undefined : startNavigationProgress}
              />
            }
            className={className}
          >
            {body}
          </Button>
        ) : (
          <Button
            key={v.id}
            variant="outline"
            size="sm"
            aria-label={label}
            aria-current={current ? "page" : undefined}
            className={className}
          >
            {body}
          </Button>
        );
      })}
    </ButtonGroup>
  );
}

/** The live switch: reads the report or comparison id from the URL. */
export function ReportViewSwitchLive({
  active,
  kind,
}: {
  active: View;
  kind: "report" | "comparison";
}) {
  const { reportId, comparisonId } = useParams<{
    reportId?: string;
    comparisonId?: string;
  }>();
  return kind === "report" ? (
    <ReportViewSwitch
      active={active}
      base={reportId ? `/reports/${reportId}` : null}
    />
  ) : (
    <ReportViewSwitch
      active={active}
      base={comparisonId ? `/compare/${comparisonId}` : null}
      kind="comparison"
    />
  );
}
