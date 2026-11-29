import * as motion from "motion/react-client";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { dataSources, legalLinks, site } from "./content";
import { productNav, solutionsNav, toolsNav } from "./nav";
import { Logo } from "./logo";
import { fadeUp, inViewOnce, stagger } from "./motion-presets";

export function Footer() {
  return (
    <footer>
      <Separator />
      <motion.div
        variants={stagger(0.08)}
        initial="hidden"
        whileInView="visible"
        viewport={inViewOnce}
        className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,0.85fr))_minmax(0,1.2fr)]"
      >
        <motion.div variants={fadeUp}>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-foreground/65">
            {site.tagline}. Branded, data-backed reports for any Canadian
            address.
          </p>
        </motion.div>

        {[productNav, solutionsNav, toolsNav].map((group) => (
          <motion.nav key={group.label} variants={fadeUp} aria-label={group.label}>
            <h2 className="text-sm font-semibold">{group.label}</h2>
            <ul className="mt-4 space-y-2.5">
              {[...group.items, ...(group.all ? [group.all] : [])].map((link) => (
                <li key={link.href}>
                  <Button
                    variant="link"
                    nativeButton={false}
                    render={
                      link.href.includes("#") ? (
                        <a href={link.href} />
                      ) : (
                        <Link href={link.href} />
                      )
                    }
                    className="h-auto p-0 text-left font-normal whitespace-normal text-foreground/65 hover:text-foreground"
                  >
                    {link.label}
                  </Button>
                </li>
              ))}
            </ul>
          </motion.nav>
        ))}

        <motion.div variants={fadeUp}>
          <h2 className="text-sm font-semibold">Data sources</h2>
          <p className="mt-4 text-sm leading-relaxed text-foreground/65">
            {dataSources.join(" · ")}
          </p>
        </motion.div>
      </motion.div>

      <Separator />
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs leading-relaxed text-foreground/65 sm:px-8 md:flex-row md:justify-between">
        <p className="max-w-3xl">
          Reports are for reference only and may contain errors or outdated
          data. Check zoning, lot lines, school catchments and other important
          details with the relevant authority before relying on them. Each
          report lists its data sources and the date of each dataset.
        </p>
        <div className="flex shrink-0 items-center gap-4">
          <nav aria-label="Legal" className="flex items-center gap-4">
            {legalLinks.map((link) => (
              <Button
                key={link.href}
                variant="link"
                nativeButton={false}
                render={<Link href={link.href} />}
                className="h-auto p-0 text-xs font-normal text-foreground/65 hover:text-foreground"
              >
                {link.label}
              </Button>
            ))}
          </nav>
          <p>© {site.name}</p>
        </div>
      </div>
    </footer>
  );
}
