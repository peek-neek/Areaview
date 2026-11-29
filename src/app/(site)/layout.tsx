import { Footer } from "@/components/globals/homepage/footer";
import { HashScroll } from "@/components/globals/homepage/hash-scroll";
import { Header } from "@/components/globals/homepage/header";

/**
 * The public site: one sticky header and footer shared by every page.
 * They live here, not in each page, so moving between pages keeps the
 * header mounted and Next can scroll the new page to the top. A page whose
 * first element is a sticky header always looks "already at the top" to the
 * router's scroll check, so it kept the previous page's scroll position.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-site className="contents">
      <Header />
      {children}
      <Footer />
      <HashScroll />
    </div>
  );
}
