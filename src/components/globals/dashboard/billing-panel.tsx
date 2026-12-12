import { auth } from "@clerk/nextjs/server";
import { AlertCircleIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from "@/components/ui/item";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { BILLING_ERRORS } from "@/lib/billing";
import { FAIR_USE, NEIGHBOURHOOD_METERS } from "@/lib/plan-limits";
import { SeePlansButton } from "./see-plans-prompt";
import { getEntitlement, reportsLeft } from "@/server/billing";
import { newAreaAllowance } from "@/server/entitlements";

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });

/** Plain <a> (not next/link): the route creates a Stripe session, so no prefetch. */
function ManageButton({ label = "Manage billing" }: { label?: string }) {
  return (
    <Button
      nativeButton={false}
      render={<a href="/billing/portal" />}
      variant="outline"
      size="sm"
    >
      {label}
    </Button>
  );
}

/** Said when the fair-use ceiling on new analyses refused one. */
function FairUseAlert() {
  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>That&apos;s a lot of analyses in a short time</AlertTitle>
      <AlertDescription>
        Unlimited analyses have a fair-use ceiling of {FAIR_USE.perDay} a day
        and {FAIR_USE.per30Days} every 30 days, to keep the service fast for
        everyone. Nothing was used. Try again later, or contact us if you need
        more.
      </AlertDescription>
    </Alert>
  );
}

/** Why a free analysis was refused for the account's email, if it was. */
const FREE_ACCOUNT_REFUSALS: Record<string, { title: string; body: string }> = {
  [BILLING_ERRORS.verifyEmail]: {
    title: "Verify your email to use your free analyses",
    body: "Open your account menu (bottom left), choose Manage account and verify your email address, then try again. Nothing was used.",
  },
  [BILLING_ERRORS.disposableEmail]: {
    title: "Free analyses need a permanent email address",
    body: "Temporary inboxes can't use the free analyses. Add your regular email in Manage account (your account menu, bottom left) and make it your primary address, or choose a plan. Nothing was used.",
  },
  [BILLING_ERRORS.inboxUsed]: {
    title: "This email has already used its free analyses",
    body: "The free analyses come once per email inbox, and another account with this inbox has used them. Choose a plan for unlimited analyses. Nothing was used.",
  },
};

function FreeAccountAlert({ billing }: { billing: string | string[] | undefined }) {
  const refusal = typeof billing === "string" ? FREE_ACCOUNT_REFUSALS[billing] : undefined;
  if (!refusal) return null;
  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>{refusal.title}</AlertTitle>
      <AlertDescription>{refusal.body}</AlertDescription>
    </Alert>
  );
}

/**
 * Under the address search: the user's plan and usage (Basic: the free
 * analyses and chat messages, with "Choose a plan"). Also explains why an
 * analysis was refused (?billing=…). The dashboard page confirms a finished
 * checkout (?checkout=…) with a toast.
 */
export async function BillingPanel({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ userId }, params] = await Promise.all([auth(), searchParams]);
  if (!userId) return null;
  const [entitlement, newAreas] = await Promise.all([
    getEntitlement(userId),
    newAreaAllowance(userId),
  ]);

  if (!entitlement.subscribed) {
    return <BasicPanel entitlement={entitlement} params={params} />;
  }

  const { planName, interval, status, reportsUsed, currentPeriodEnd, chatUsed, chatLimit } =
    entitlement;
  const onStarter = !entitlement.sellerTools;
  const renews = currentPeriodEnd ? dateFormat.format(currentPeriodEnd) : null;

  return (
    <div className="grid gap-3">
      {status === "past_due" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Your last payment didn&apos;t go through</AlertTitle>
          <AlertDescription>
            Update your card to keep your plan. We&apos;ll retry automatically.
          </AlertDescription>
        </Alert>
      )}
      {params.billing === BILLING_ERRORS.fairUse && <FairUseAlert />}
      <Item variant="outline">
        <ItemContent className="gap-2">
          <ItemTitle>
            <Badge variant="secondary">
              {planName} · {interval === "annual" ? "Annual" : "Monthly"}
            </Badge>
            <span className="font-normal text-foreground/60">
              {entitlement.cancelAtPeriodEnd
                ? `Ends ${renews}`
                : renews && `Renews ${renews}`}
            </span>
          </ItemTitle>
          <p className="flex text-sm text-foreground/70">
            Property analyses
            <span className="ml-auto text-muted-foreground tabular-nums">
              Unlimited · {reportsUsed} this month
            </span>
          </p>
          {newAreas.limit != null && (
            <NewAreaUsage
              used={newAreas.used}
              limit={newAreas.limit}
              freesAt={newAreas.freesAt}
            />
          )}
          <ChatUsage used={chatUsed} limit={chatLimit} />
          {onStarter && (
            <p className="text-sm text-foreground/60">
              Selling a home? Pro adds the marketing kit, playbook, map video,
              share links and leads.
            </p>
          )}
        </ItemContent>
        <ItemActions>
          <ManageButton label={onStarter ? "Switch to Pro" : "Manage billing"} />
        </ItemActions>
      </Item>
    </div>
  );
}

/**
 * Analyses that needed fresh map lookups (no recent analysis within
 * NEIGHBOURHOOD_METERS to share from) in the last 30 days.
 */
function NewAreaUsage({
  used,
  limit,
  freesAt,
}: {
  used: number;
  limit: number;
  freesAt: Date | null;
}) {
  const shown = Math.min(used, limit);
  return (
    <div className="grid gap-1">
      <Progress value={limit > 0 ? (shown / limit) * 100 : 0}>
        <ProgressLabel className="font-normal text-foreground/70">
          New neighbourhoods (30 days)
        </ProgressLabel>
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          {shown} of {limit}
        </span>
      </Progress>
      <p className="text-xs text-foreground/55">
        Homes within {NEIGHBOURHOOD_METERS} m of a recent analysis share its
        map data and don&apos;t count.
        {freesAt && ` The next one opens up ${dateFormat.format(freesAt)}.`}
      </p>
    </div>
  );
}

/**
 * AI chat in the open 4-hour window (it resets fully once the window
 * closes), or "Unlimited" on a plan.
 */
function ChatUsage({ used, limit }: { used: number; limit: number | null }) {
  if (limit === null) {
    return (
      <p className="flex text-sm text-foreground/70">
        AI chat
        <span className="ml-auto text-muted-foreground">Unlimited</span>
      </p>
    );
  }
  return (
    <Progress value={Math.min(100, (used / limit) * 100)}>
      <ProgressLabel className="font-normal text-foreground/70">
        AI chat messages (resets every 4 hours)
      </ProgressLabel>
      <span className="ml-auto text-sm text-muted-foreground tabular-nums">
        {Math.min(used, limit)} of {limit}
      </span>
    </Progress>
  );
}

type Entitlement = Awaited<ReturnType<typeof getEntitlement>>;

/**
 * Basic (no subscription): the free analyses and chat messages, and the way
 * to more (a plan).
 */
function BasicPanel({
  entitlement,
  params,
}: {
  entitlement: Entitlement;
  params: Record<string, string | string[] | undefined>;
}) {
  const { reportsUsed, chatUsed, chatLimit, status } = entitlement;
  const limit = entitlement.reportsLimit ?? 0;
  const freeLeft = reportsLeft(entitlement) ?? 0;
  const out = freeLeft === 0;
  const ended = status === "canceled" || status === "unpaid";

  return (
    <div className="grid gap-3">
      {ended && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Your plan has ended</AlertTitle>
          <AlertDescription>
            You&apos;re on Basic now. Choose a plan for unlimited analyses and
            AI chat.
          </AlertDescription>
        </Alert>
      )}
      {params.billing === BILLING_ERRORS.fairUse && <FairUseAlert />}
      <FreeAccountAlert billing={params.billing} />
      {params.billing === BILLING_ERRORS.compareLimit && !out && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Not enough free analyses left for this comparison</AlertTitle>
          <AlertDescription>
            Comparing two new addresses uses two analyses, and you have{" "}
            {freeLeft} left. Nothing was used. Compare with a property you
            already have an analysis for (from the last 30 days), which is
            free, or choose a plan for unlimited analyses.
          </AlertDescription>
        </Alert>
      )}
      {out && !ended && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>You&apos;ve used your free analyses</AlertTitle>
          <AlertDescription>
            Choose a plan for unlimited analyses and AI chat. Starter is made
            for house hunting.
          </AlertDescription>
        </Alert>
      )}
      <Item variant="outline">
        <ItemContent className="gap-2">
          <ItemTitle>
            <Badge variant="secondary">Basic · Free</Badge>
            <span className="font-normal text-foreground/60">
              {limit} free analyses, enough to compare two homes
            </span>
          </ItemTitle>
          <Progress value={limit > 0 ? Math.min(100, (reportsUsed / limit) * 100) : 100}>
            <ProgressLabel className="font-normal text-foreground/70">
              Free analyses
            </ProgressLabel>
            <span className="ml-auto text-sm text-muted-foreground tabular-nums">
              {Math.min(reportsUsed, limit)} of {limit} used
            </span>
          </Progress>
          <ChatUsage used={chatUsed} limit={chatLimit} />
        </ItemContent>
        <ItemActions>
          <SeePlansButton
            label="Choose a plan"
            variant={out ? "default" : "outline"}
          />
        </ItemActions>
      </Item>
    </div>
  );
}

export function BillingPanelSkeleton() {
  return <Skeleton className="h-[106px] w-full" />;
}
