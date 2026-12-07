import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { AuthShowcase } from "@/components/globals/auth/auth-showcase";
import { Logo } from "@/components/globals/homepage/logo";
import { Button } from "@/components/ui/button";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh flex-1 lg:grid-cols-2">
      <AuthShowcase />

      <div className="flex flex-col px-5 py-5 sm:px-8">
        <header className="flex h-12 items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href="/" />}
            className="h-9 px-3 font-normal text-foreground/65 hover:text-foreground"
          >
            <ArrowLeftIcon aria-hidden data-icon="inline-start" />
            Back to home
          </Button>
        </header>

        {/* No entrance animation: it started hidden in the server HTML, so
            the form's skeleton showed as a blank space, then slid up. */}
        <main className="flex flex-1 items-center justify-center py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
