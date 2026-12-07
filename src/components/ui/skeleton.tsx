import { cn } from "cn"

// bg-foreground/10 rather than bg-muted: muted is nearly the page colour,
// so the shapes barely showed. A shade greyer reads clearly everywhere.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-foreground/10", className)}
      {...props}
    />
  )
}

export { Skeleton }
