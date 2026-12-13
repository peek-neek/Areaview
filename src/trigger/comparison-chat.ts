import { chat } from "@trigger.dev/sdk/ai";
import { agentProfile } from "../server/ai/agent-profile";
import { isStepCount } from "ai";
import { z } from "zod";
import { parseTravelMode } from "../lib/travel";
import { comparisonChatStorage } from "../server/ai/chat-storage";
import {
  type ComparedReports,
  comparisonInstructions,
  comparisonTools,
} from "../server/ai/comparison-chat";
import { chatModel, chatProviderOptions } from "../server/ai/property-chat";
import {
  comparisonIdOfChat,
  comparisonStore,
} from "../server/comparison-store";
import {
  chatRefusalMessage,
  getChatAllowance,
  recordChatMessage,
} from "../server/entitlements";
import { reportStore } from "../server/report-store";

/** The comparison a chat belongs to, with every full report. Fresh every turn. */
async function chatComparison(chatId: string) {
  const comparison = await comparisonStore.findById(comparisonIdOfChat(chatId));
  if (!comparison) throw new Error("This chat's comparison no longer exists.");
  const found = await Promise.all(
    comparison.reportIds.map((id) => reportStore.findWithDetails(id)),
  );
  if (found.length < 2 || found.some((r) => !r))
    throw new Error("An analysis in this comparison no longer exists.");
  return {
    comparison,
    reports: found as NonNullable<(typeof found)[number]>[] satisfies ComparedReports,
  };
}

/**
 * The comparison chat as a durable agent, like the property chat: one
 * long-lived run per conversation, history saved on the comparison. Answers
 * cover the compared properties (A to E) only.
 */
export const comparisonChat = chat
  .withClientData({
    // The agent's walk / car choice, sent with every message.
    schema: z.object({
      travelMode: z.enum(["walk", "drive"]).optional(),
    }),
  })
  .agent({
    id: "comparison-chat",
    storage: comparisonChatStorage,
    // Each tool takes a property letter; resolved per turn from the chat id.
    tools: async ({ chatId }) => {
      const { reports } = await chatComparison(chatId);
      return comparisonTools(reports, chatModel()?.provider === "openai");
    },
    // Same monthly AI chat allowance as the property chat.
    onTurnStart: async ({ chatId }) => {
      const { comparison } = await chatComparison(chatId);
      const allowance = await getChatAllowance(comparison.userId);
      if (!allowance.allowed) throw new Error(chatRefusalMessage(allowance));
    },
    // Count each answered turn against the allowance (filed under the
    // first report).
    onTurnComplete: async ({ chatId, responseMessage, error }) => {
      if (error || !responseMessage) return;
      const { comparison } = await chatComparison(chatId);
      await recordChatMessage({
        messageId: responseMessage.id,
        userId: comparison.userId,
        reportId: comparison.reportIds[0],
      });
    },
    uiMessageStreamOptions: {
      sendSources: true,
      // Never send internals (keys, stacks) to the browser.
      onError: (error) => {
        console.error("[comparison-chat]", error);
        return "Something went wrong answering that. Try again.";
      },
    },
    run: async ({
      messages,
      chatId,
      clientData,
      tools,
      signal,
      streamText,
    }) => {
      const { comparison, reports } = await chatComparison(chatId);
      const picked = chatModel();
      if (!picked) {
        throw new Error(
          "AI isn't configured. Add OPENAI_API_KEY to the Trigger.dev environment.",
        );
      }
      const mode = parseTravelMode(clientData?.travelMode);
      const agent = await agentProfile(comparison.userId);
      return streamText({
        model: picked.model,
        instructions: comparisonInstructions(
          reports,
          mode,
          picked.provider === "openai",
          agent,
        ),
        messages,
        tools,
        abortSignal: signal,
        // Comparing often needs a tool call per property: a few more steps.
        stopWhen: isStepCount(10),
        providerOptions: chatProviderOptions(
          picked.provider,
          `compare:${comparison.id}`,
        ),
      });
    },
  });
