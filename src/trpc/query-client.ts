import {
  defaultShouldDehydrateQuery,
  QueryClient,
} from "@tanstack/react-query";
// To enable superjson, import it here and uncomment the two lines below,
// with the transformer in init.ts and client.tsx.

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
      },
      dehydrate: {
        // serializeData: superjson.serialize,
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
        // Next.js detects dynamic pages by catching the errors we throw, so
        // we must not redact them here. Next.js redacts with a better digest
        // of its own.
        shouldRedactErrors: () => false,
      },
      hydrate: {
        // deserializeData: superjson.deserialize,
      },
    },
  });
}
