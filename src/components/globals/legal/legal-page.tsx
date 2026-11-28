import type { ReactNode } from "react";
import { legal } from "@/components/globals/homepage/content";
import { Footer } from "@/components/globals/homepage/footer";
import { Header } from "@/components/globals/homepage/header";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export type LegalSection = { id: string; title: string; body: ReactNode };

/**
 * Privacy policy and terms: the homepage's header and footer, a contents
 * list and numbered sections. Body copy is plain JSX (p, ul, a, strong);
 * the wrapper styles it so the pages don't repeat classes.
 */
export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <>
      <Header />
      <main id="top" className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-sm text-foreground/65">Last updated {legal.updated}</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <div className="legal-prose mt-6 text-lg leading-relaxed text-foreground/75">
          {intro}
        </div>

        <nav aria-label="Contents" className="mt-10 border p-5">
          <h2 className="text-sm font-semibold">Contents</h2>
          <ol className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {sections.map((section, i) => (
              <li key={section.id}>
                <Button
                  variant="link"
                  nativeButton={false}
                  render={<a href={`#${section.id}`} />}
                  className="h-auto p-0 text-left font-normal whitespace-normal text-foreground/65 hover:text-foreground"
                >
                  {i + 1}. {section.title}
                </Button>
              </li>
            ))}
          </ol>
        </nav>

        <Separator className="my-12" />

        <div className="space-y-12">
          {sections.map((section, i) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="text-2xl font-semibold tracking-tight">
                {i + 1}. {section.title}
              </h2>
              <div className="legal-prose mt-4 leading-relaxed text-foreground/75">
                {section.body}
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}

/** The contact address as a mailto link. */
export function ContactEmail() {
  return <a href={`mailto:${legal.contactEmail}`}>{legal.contactEmail}</a>;
}
