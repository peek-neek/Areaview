import Link from "next/link";
import { cn } from "cn";
import { BrandMark } from "@/components/globals/brand-mark";
import { site } from "./content";

export function Logo({
  className,
  href = "/",
  ...props
}: {
  className?: string;
  href?: string;
} & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link
      {...props}
      href={href}
      aria-label={`${site.name} home`}
      className={cn(
        "inline-flex items-center gap-2 font-semibold tracking-tight",
        className,
      )}
    >
      <BrandMark />
      <span data-slot="wordmark" className="text-lg">
        {site.name}
      </span>
    </Link>
  );
}
