// Who the chat is talking to: the agent's name and contact details, so the
// assistant can sign the emails, scripts and posts it drafts for them.
// Shared by the Next.js Head Start route and the Trigger.dev agents, so it
// uses Clerk's backend client directly and no "server-only" import.
import { createClerkClient } from "@clerk/backend";
import { getAgentBranding } from "../branding";

export type AgentProfile = {
  name?: string;
  title?: string;
  brokerage?: string;
  email?: string;
  phone?: string;
  website?: string;
};

/** A profile is read on every chat turn: keep it for a few minutes. */
const TTL_MS = 5 * 60_000;
const cache = new Map<string, { at: number; profile: AgentProfile | null }>();

const clean = (v: string | null | undefined) => v?.trim() || undefined;

/**
 * The agent's details: what they saved for their PDF branding first (it's
 * how they want to appear to clients), then their account name and email.
 * Never throws: a chat answers without a profile rather than not at all.
 */
export async function agentProfile(userId: string): Promise<AgentProfile | null> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.profile;

  const [branding, user] = await Promise.all([
    getAgentBranding(userId).catch(() => null),
    process.env.CLERK_SECRET_KEY
      ? createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY })
          .users.getUser(userId)
          .catch(() => null)
      : Promise.resolve(null),
  ]);
  const accountName = clean(
    user?.fullName ?? [user?.firstName, user?.lastName].filter(Boolean).join(" "),
  );
  const profile: AgentProfile = {
    name: clean(branding?.name) ?? accountName,
    title: clean(branding?.title),
    brokerage: clean(branding?.brokerage),
    email: clean(branding?.email) ?? clean(user?.primaryEmailAddress?.emailAddress),
    phone: clean(branding?.phone),
    website: clean(branding?.website),
  };
  const result = Object.values(profile).some(Boolean) ? profile : null;
  cache.set(userId, { at: Date.now(), profile: result });
  return result;
}

const LABELS: [keyof AgentProfile, string][] = [
  ["name", "Name"],
  ["title", "Title"],
  ["brokerage", "Brokerage"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["website", "Website"],
];

/** The block appended to a chat's instructions (empty without a profile). */
export function agentProfileInstructions(profile: AgentProfile | null): string {
  if (!profile) return "";
  const lines = LABELS.flatMap(([key, label]) =>
    profile[key] ? [`${label}: ${profile[key]}`] : [],
  );
  const first = profile.name?.split(/\s+/)[0];
  return `

<agent_profile>
${lines.join("\n")}
</agent_profile>

About the agent you're helping (from their account and saved branding):
- This is who you're talking to.${first ? ` You may greet them as ${first} now and then, but don't open every answer with their name.` : ""}
- When you draft anything they'll send or publish (emails, letters, texts, scripts, social posts, listing campaign copy), sign it with their details from agent_profile, for example a sign-off with their name, title, brokerage, phone and email. Regulators expect advertising to name the brokerage, so include it in marketing copy when you have it.
- Use only the details above. If one is missing, leave a clear placeholder like [your phone] instead of inventing it.
- Don't add their contact details to answers that aren't drafts, and never describe them in the property's copy.`;
}
