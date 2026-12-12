// Plan allowances, shared by the server (which enforces them, see
// server/entitlements.ts) and the pricing page (which shows them). Plain
// data, safe in client bundles.

/** How long an AI chat window lasts before its message cap resets. */
export const CHAT_WINDOW_MS = 4 * 60 * 60 * 1000;

export type Limits = {
  /** New analyses: Basic counts all time; null is unlimited (fair use applies). */
  reports: number | null;
  /**
   * Analyses that pay for their own map lookups, every 30 days: homes in a
   * neighbourhood nobody has analysed lately. Homes within NEIGHBOURHOOD_METERS
   * of a recent analysis (anyone's) reuse its lookups and never count. Null:
   * no separate cap (Basic's two analyses are the cap).
   */
  newAreasPer30Days: number | null;
  /** AI chat messages per 4-hour window; null is unlimited. */
  chat: number | null;
  /**
   * The seller's tools: the Marketing, Playbook and Video tabs, rewrites and
   * translations, share links and the leads they collect.
   */
  sellerTools: boolean;
};

/**
 * Allowances per plan, on both monthly and annual billing. Basic is for
 * everyone, Starter for buyers (every analysis tab, unlimited homes, a
 * monthly number of new neighbourhoods), Pro for sellers and their agents
 * (more neighbourhoods, plus marketing, video, sharing and leads). Keep
 * in step with the Stripe prices (lookup keys in server/billing.ts) and
 * pricingPlans in homepage/content.ts.
 */
export const PLAN_LIMITS = {
  starter: { reports: null, newAreasPer30Days: 5, chat: null, sellerTools: false },
  pro: { reports: null, newAreasPer30Days: 12, chat: null, sellerTools: true },
} as const satisfies Record<"starter" | "pro", Limits>;

/**
 * Basic: every signed-in user without a subscription. Two analyses ever
 * (enough to try Compare), counted over all time, so analyses from an
 * earlier subscription use them up too.
 */
export const BASIC_LIMITS = {
  reports: 2,
  newAreasPer30Days: null,
  chat: 10,
  sellerTools: false,
} as const satisfies Limits;

/**
 * Two homes this close share one neighbourhood: the second reuses the
 * first's places, transit and commute (measured again from its own spot),
 * instead of paying for the lookups again. About a 5-minute walk.
 */
export const NEIGHBOURHOOD_METERS = 400;

/**
 * Ceilings on "unlimited", so no account can cost more than it pays. Each
 * is counted from usage records kept when reports are deleted.
 * - analyses: stops scripts and shared logins, not people house hunting.
 * - chat: messages a day and a month, every plan (Basic also has its
 *   4-hour cap).
 * - chatMapLookups: the chat's Google searches and routes (find_places,
 *   travel_time) every 30 days; past it the chat answers from the analysis.
 * - videos / videoRenders: Pro's map video scripts and MP4 exports.
 * - rewrites: Pro's rewrites and translations.
 */
export const FAIR_USE = {
  perDay: 20,
  per30Days: 150,
  chatPerDay: 50,
  chatPer30Days: 300,
  chatMapLookupsPer30Days: { basic: 5, plan: 40 },
  videosPer30Days: 20,
  videoRendersPer30Days: 20,
  rewritesPer30Days: 200,
} as const;

/** Report tabs that need the seller's tools (Pro). */
export const SELLER_TABS = ["marketing", "playbook", "video", "leads"] as const;
export type SellerTab = (typeof SELLER_TABS)[number];

export const isSellerTab = (tab: string): tab is SellerTab =>
  (SELLER_TABS as readonly string[]).includes(tab);
