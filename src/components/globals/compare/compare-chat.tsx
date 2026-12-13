"use client";

import {
  useQueryClient,
  useSuspenseQueries,
  useSuspenseQuery,
} from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { GlobeIcon, PenLineIcon, ScaleIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { useState } from "react";
import {
  mintComparisonChatToken,
  newComparisonChat,
  startComparisonChat,
} from "@/components/globals/chat/actions";
import {
  ChatSession,
  type ChatSuggestion,
} from "@/components/globals/chat/property-chat";
import { useTRPC } from "@/trpc/client";
import { StickyNote } from "@/components/globals/report/sticky-note";
import { SideChip, sideAt } from "./compare-shared";

/** One of each kind: comparing from the reports, beyond them, and writing. */
const SUGGESTIONS: ChatSuggestion[] = [
  {
    icon: ScaleIcon,
    question: "Compare the homes in a table: what does each do better?",
  },
  {
    icon: GlobeIcon,
    question: "Which one is closest to a big grocery store, and by how much?",
  },
  {
    icon: PenLineIcon,
    question:
      "Write a short message to my buyers explaining how these homes differ.",
  },
];

const streetOf = (full: string) => full.split(",")[0]!.trim();

/**
 * The chat about a comparison: one conversation covering the compared
 * homes (A to E) only, on the comparison-chat agent.
 */
export function CompareChat({ comparisonId }: { comparisonId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: comparison } = useSuspenseQuery(
    trpc.comparison.byId.queryOptions({ id: comparisonId }),
  );
  if (!comparison) notFound();
  // Both prefetched by the page, so the two don't wait on each other.
  const { data: thread } = useSuspenseQuery(
    trpc.comparison.chatThread.queryOptions({ id: comparisonId }),
  );
  const reports = useSuspenseQueries({
    queries: comparison.reportIds.map((id) =>
      trpc.report.byId.queryOptions({ id }),
    ),
    combine: (results) => results.map((r) => r.data),
  });
  const [starting, setStarting] = useState(false);
  if (reports.some((r) => !r)) notFound();

  // "New chat": a fresh thread (new chat id, new durable session).
  const startNewChat = async () => {
    setStarting(true);
    try {
      const chatId = await newComparisonChat(comparisonId);
      queryClient.setQueryData(
        trpc.comparison.chatThread.queryKey({ id: comparisonId }),
        { chatId, messages: [], session: null },
      );
    } finally {
      setStarting(false);
    }
  };

  const homes = reports.map((r, i) => {
    const full = r!.property?.formattedAddress ?? r!.inputAddress;
    return { side: sideAt(i), report: r!, full, street: streetOf(full) };
  });
  const streets = homes.map((h) => h.street);
  const two = homes.length === 2;
  const listed = two
    ? `${streets[0]} and ${streets[1]}`
    : `${streets.slice(0, -1).join(", ")} and ${streets.at(-1)}`;

  return (
    <ChatSession
      key={thread.chatId}
      chatId={thread.chatId}
      // Saved by the agent as UI messages; tRPC's JSON typing loses that.
      initialMessages={thread.messages as unknown as UIMessage[]}
      session={thread.session}
      agent={{
        task: "comparison-chat",
        accessToken: ({ chatId }) => mintComparisonChatToken(chatId),
        startSession: ({ chatId, clientData }) =>
          startComparisonChat({ chatId, clientData }),
      }}
      context={
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
          {homes.map((h, i) => (
            <span key={h.side} className="contents">
              {i > 0 && <span className="shrink-0 text-foreground/40">vs</span>}
              <span
                className="flex min-w-0 items-center gap-1.5"
                title={h.full}
              >
                <SideChip side={h.side} />
                {/* Three or more: the letters alone on small screens. */}
                <span className={two ? "truncate" : "truncate max-md:sr-only"}>
                  {h.street}
                </span>
                {two && (
                  <StickyNote report={h.report} street={h.street} size="sm" />
                )}
              </span>
            </span>
          ))}
        </span>
      }
      intro={{
        title: `Ask about ${listed}`,
        description: two
          ? "Answers compare both analyses side by side, with Google Maps and the web for anything else. This chat covers these two homes only. Times follow your walk / car setting."
          : `Answers compare all ${homes.length} analyses side by side, with Google Maps and the web for anything else. This chat covers these homes only. Times follow your walk / car setting.`,
        suggestions: SUGGESTIONS,
      }}
      placeholder={
        two
          ? `Ask about ${streets[0]} or ${streets[1]}…`
          : "Ask about any of these homes…"
      }
      hint={`Uses ${two ? "both" : "all"} analyses, Google Maps and the web · check before sharing`}
      onNewChat={startNewChat}
      startingNewChat={starting}
    />
  );
}
