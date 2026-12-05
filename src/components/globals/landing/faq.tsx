import { CircleHelpIcon } from "lucide-react";
import { cn } from "cn";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs } from "@/components/globals/homepage/content";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { BAND, SectionHead } from "./section-head";

/**
 * Questions and answers. Every answer stays in the page while closed, so
 * search engines read it (the pages' FAQPage data repeats the same text).
 */
export function Faq({
  items = faqs,
  title = "Questions agents ask us.",
}: {
  items?: readonly { q: string; a: string }[];
  title?: string;
} = {}) {
  return (
    <section id="faq" aria-labelledby="faq-title" className={BAND.muted}>
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
        <SectionHead
          id="faq-title"
          icon={CircleHelpIcon}
          accent={SECTION_ACCENT.overview}
          eyebrow="FAQ"
          title={title}
          className="lg:col-span-4 lg:self-start lg:sticky lg:top-24"
        />
        <Accordion className={cn(WIDGET, "px-5 sm:px-7 lg:col-span-8")}>
          {items.map((faq) => (
            <AccordionItem key={faq.q} className="border-b last:border-b-0">
              <AccordionTrigger className="py-5 text-base font-semibold hover:no-underline sm:text-[17px]">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent
                hiddenUntilFound
                className="pb-5 text-base leading-relaxed text-foreground/65"
              >
                <p>{faq.a}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
