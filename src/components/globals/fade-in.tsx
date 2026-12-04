import { cn } from "cn";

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
