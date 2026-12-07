import { cn } from "cn";
import { Suspense } from "react";

/**
 * Eases its content in when it mounts: wrap what replaces a skeleton (a
 * Suspense boundary's children, or the loaded branch of `isPending ? … : …`).
 * Plain CSS, so it works in server components and doesn't wait for hydration.
 */
export function FadeIn({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("animate-content-in motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

/**
 * A Suspense boundary whose content, once loaded, takes the skeleton's
 * place and eases in there. Works in server components.
 */
export function RevealSuspense({
  fallback,
  children,
}: {
  fallback: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={fallback}>
      <FadeIn>{children}</FadeIn>
    </Suspense>
  );
}
