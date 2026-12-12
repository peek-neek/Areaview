import { Skeleton } from "@/components/ui/skeleton";
import { LoadingSignal } from "@/components/globals/top-progress";

/** Mirrors PropertyChat: property bar, empty state, composer. */
export function ChatSkeleton() {
  return (
    <div
      className="flex h-[calc(100svh-3.5rem)] flex-col"
      aria-busy="true"
      aria-label="Loading chat"
    >
      <LoadingSignal />
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
        <Skeleton className="size-4" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="ml-auto h-7 w-24" />
      </div>
      {/* The empty conversation: the AI mark, heading, one line, three
          suggestions, centred both ways like PropertyChat's EmptyState. */}
      <div className="flex flex-1 overflow-hidden px-4 py-6 sm:px-6">
        <div className="m-auto flex w-full max-w-3xl flex-col items-center px-4 py-10">
          <Skeleton className="mb-4 size-10" />
          <span className="flex h-7 items-center">
            <Skeleton className="h-5 w-72 max-w-full" />
          </span>
          <span className="mt-1.5 flex h-5 w-full justify-center">
            <Skeleton className="h-3.5 w-96 max-w-full self-center" />
          </span>
          <div className="mt-8 grid w-full gap-2 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[3.8125rem] w-full" />
            ))}
          </div>
        </div>
      </div>
      <div className="shrink-0 border-t px-4 py-3 sm:px-6">
        <Skeleton className="mx-auto h-[5.25rem] w-full max-w-3xl" />
      </div>
    </div>
  );
}
