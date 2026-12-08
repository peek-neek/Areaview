import { CheckIcon } from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  dataSources,
  reportSections,
  site,
} from "@/components/globals/homepage/content";
import { Logo } from "@/components/globals/homepage/logo";

const facts = [
  { value: "1 free", label: "Analysis, no card needed" },
  { value: String(reportSections.length), label: "Analysis sections" },
  { value: String(dataSources.length), label: "Data sources" },
];

/** What every report comes with (see the homepage's feature chapters). */
const deliverables = [
  "Neighbourhood analysis",
  "Listing copy",
  "Showing playbook",
  "PDF",
  "Map video",
  "Share link",
];

export function AuthShowcase() {
  return (
    <aside className="relative hidden p-3 lg:block">
      <div className="relative h-full min-h-[40rem] overflow-hidden">
        <Image
          src="/images/hero-home.jpg"
          alt=""
          fill
          preload
          sizes="50vw"
          className="animate-ken-burns object-cover motion-reduce:animate-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/40" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
          <Logo className="text-white" />

          {/* No entrance: it showed as a blank panel, then slid in. */}
          <div className="max-w-xl text-white">
            <div>
              <Badge
                variant="outline"
                className="h-auto gap-2 border-white/30 bg-white/10 px-3 py-1 text-white backdrop-blur-md"
              >
                <span className="size-1.5 bg-primary" />
                Built for Canadian real estate agents
              </Badge>
            </div>
            <h2
              className="mt-6 text-3xl leading-tight font-semibold tracking-tight text-balance xl:text-4xl"
            >
              Property analysis for any Canadian address.
            </h2>
            <p
              className="mt-4 max-w-md text-base leading-relaxed text-white/75 text-pretty"
            >
              Type the address and {site.name} does the homework: the
              neighbourhood, the commute, the schools and the copy, ready in
              minutes.
            </p>

            <ul
              aria-label="Every analysis includes"
              className="mt-6 flex flex-wrap gap-2"
            >
              {deliverables.map((item) => (
                <li key={item}>
                  <Badge
                    variant="outline"
                    className="h-auto border-white/25 bg-white/5 px-2.5 py-1 text-white/90 backdrop-blur-md"
                  >
                    <CheckIcon aria-hidden data-icon="inline-start" className="text-white/70" />
                    {item}
                  </Badge>
                </li>
              ))}
            </ul>

            <ul
              className="mt-10 grid grid-cols-3 gap-3"
            >
              {facts.map((fact) => (
                <li key={fact.label}>
                  <Card className="gap-1 bg-white/10 px-4 py-3.5 text-white ring-white/20 backdrop-blur-md">
                    <span className="text-xl font-semibold">{fact.value}</span>
                    <span className="text-xs text-white/70">{fact.label}</span>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </aside>
  );
}
