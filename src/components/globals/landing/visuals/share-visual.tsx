"use client";

import { CheckIcon, GlobeIcon, LinkIcon, LockIcon, Share2Icon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EASE, Frame, SampleTag, useAutoCycle } from "../shared";
import { SAMPLE_HOME } from "../sample";

const ACCESS = [
  { id: "anyone", label: "Anyone with the link", icon: GlobeIcon },
  { id: "invited", label: "Only people I invite", icon: LockIcon },
] as const;

const TABS = [
  ["Overview", true],
  ["Amenities", true],
  ["Commute", true],
  ["Schools", true],
  ["Safety", true],
  ["Calculators", false],
] as const;

const INVITED = ["j.chen@example.com", "priya.s@example.com"];

export function ShareVisual() {
  const { ref, index, select } = useAutoCycle(ACCESS.length, 3600);
  const reduce = useReducedMotion();
  const access = ACCESS[index];

  return (
    <div ref={ref}>
      <Frame
        title={
          <span className="flex items-center gap-2">
            <Share2Icon aria-hidden className="size-4 text-primary" />
            Share {SAMPLE_HOME.street}
          </span>
        }
        action={<Badge variant="outline">View only</Badge>}
        bodyClassName="space-y-5 p-5"
      >
        <div className="space-y-2">
          <p className="text-xs font-medium text-foreground/60">Who can open it</p>
          <ToggleGroup
            aria-label="Who can open the link"
            value={[access.id]}
            onValueChange={(value) => {
              const next = ACCESS.findIndex((a) => a.id === value[0]);
              if (next >= 0) select(next);
            }}
            spacing={0}
            className="grid w-full grid-cols-2 border bg-background p-0.5"
          >
            {ACCESS.map((a) => (
              <ToggleGroupItem
                key={a.id}
                value={a.id}
                size="sm"
                className="gap-1.5 rounded-none text-xs font-medium data-pressed:bg-foreground data-pressed:text-background"
              >
                <a.icon aria-hidden className="size-3.5" />
                {a.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <AnimatePresence initial={false} mode="wait">
            {access.id === "invited" ? (
              <motion.div
                key="invited"
                initial={reduce ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {INVITED.map((email) => (
                    <Badge key={email} variant="secondary">
                      {email}
                    </Badge>
                  ))}
                </div>
                <p className="pt-2 text-xs text-foreground/55">
                  They sign in with that email to view.
                </p>
              </motion.div>
            ) : (
              <motion.p
                key="anyone"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pt-2 text-xs text-foreground/55"
              >
                No account needed. Turn it off any time.
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-foreground/60">Tabs they’ll see</p>
          <div className="flex flex-wrap gap-1.5">
            {TABS.map(([tab, on]) => (
              <Badge key={tab} variant={on ? "secondary" : "outline"} className={on ? "" : "text-foreground/45"}>
                {on && <CheckIcon aria-hidden data-icon="inline-start" />}
                {tab}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <Input
            readOnly
            tabIndex={-1}
            aria-label="Share link"
            value="…/share/k7Q2x9LmR4"
            className="text-xs"
          />
          <Button size="sm" className="h-9 shrink-0" tabIndex={-1}>
            <LinkIcon aria-hidden data-icon="inline-start" />
            Copy link
          </Button>
        </div>
      </Frame>
      <SampleTag className="mt-3" />
    </div>
  );
}
