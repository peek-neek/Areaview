import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Stands in for Clerk's sign-in / sign-up card while it loads, laid out
 * like the real one (400 px wide: logo, title, subtitle, Google button,
 * "or", the fields, the button, the footer) so nothing jumps when it
 * appears. Measured from the rendered card; update it if the card's
 * options change (another social button, more fields).
 */
export function AuthFormSkeleton({
  fields = 1,
  className,
}: {
  /** Sign-in asks for 1 field first, sign-up for 2. */
  fields?: 1 | 2;
  className?: string;
}) {
  return (
    <div className={cn("w-full max-w-[25rem]", className)}>
      <div className="flex flex-col px-[39px] pt-[31px]">
        {/* Logo, title, subtitle. */}
        <Skeleton className="mx-auto size-12" />
        <div className="mt-4 flex h-6 items-center justify-center">
          <Skeleton className="h-5 w-52" />
        </div>
        <div className="mt-1 flex h-[18px] items-center justify-center">
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>

        {/* Continue with Google. */}
        <Skeleton className="mt-8 h-8 w-full" />

        {/* "or" */}
        <div className="mt-6 flex h-[18px] items-center gap-4">
          <Skeleton className="h-px flex-1" />
          <Skeleton className="h-3 w-4" />
          <Skeleton className="h-px flex-1" />
        </div>

        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="mt-6">
            <div className="flex h-[18px] items-center">
              <Skeleton className={cn("h-3.5", i === 0 ? "w-24" : "w-16")} />
            </div>
            <Skeleton className="mt-2 h-8 w-full" />
          </div>
        ))}

        {/* Continue. */}
        <Skeleton className="mt-8 h-8 w-full" />
      </div>

      {/* "Don't have an account? Sign up", then Clerk's badge. */}
      <div className="mt-6 flex h-[135px] flex-col items-center pt-2">
        <div className="flex h-[50px] items-center">
          <Skeleton className="h-3.5 w-56" />
        </div>
        <Skeleton className="mt-5 h-3 w-28" />
      </div>
    </div>
  );
}
