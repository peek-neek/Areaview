import { brandingFor, readLogo } from "@/server/branding";
import type { PdfBrand } from "./primitives";

/**
 * The footer brand: the Pro agent's (logo loaded from Blob; a missing or
 * unreadable logo just leaves it out), else Areaview's.
 */
export async function pdfBrand(userId: string): Promise<PdfBrand> {
  const branding = await brandingFor(userId, (pathname) => pathname);
  if (branding.kind === "areaview") return branding;
  const { logoSrc, ...details } = branding;
  const logo = logoSrc ? await readLogo(logoSrc) : null;
  return {
    ...details,
    logo: logo
      ? { data: logo.data, format: logo.contentType === "image/png" ? "png" : "jpg" }
      : undefined,
  };
}
