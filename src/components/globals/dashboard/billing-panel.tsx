import { legal } from "@/components/globals/homepage/content";
import { auth } from "@clerk/nextjs/server";
import { AlertCircleIcon, CheckCircle2Icon } from "lucide-react";
import {
  Alert,
  AlertAction,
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
import { SeePlansButton } from "./see-plans-prompt";
import { getEntitlement, PLANS } from "@/server/billing";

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

/**
 * Under the address search: the agent's plan and this period's report usage
 * (Basic: the free report and chat messages, with "See plans"). Also explains
 * why a report was refused (?billing=…) and confirms a finished checkout
 * (?checkout=…).
 */
export async function BillingPanel({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ userId }, params] = await Promise.all([auth(), searchParams]);
  if (!userId) return null;
  const entitlement = await getEntitlement(userId);

  const justPaid = params.checkout === "success";
  const reason = params.billing;

  if (!entitlement.subscribed) {
    return <BasicPanel entitlement={entitlement} params={params} />;
  }

  const {
    planName,
    interval,
    status,
    reportsUsed,
    reportsLimit,
    reportsResetAt,
    currentPeriodEnd,
    chatUsed,
    chatLimit,
  } = entitlement;
  const atLimit = reportsUsed >= reportsLimit;
  const onStarter = entitlement.plan === "starter";
  const renews = currentPeriodEnd ? dateFormat.format(currentPeriodEnd) : null;
  const resets = reportsResetAt ? dateFormat.format(reportsResetAt) : null;

  return (
    <div className="grid gap-3">
      {justPaid && (
        <Alert>
          <CheckCircle2Icon />
          <AlertTitle>You&apos;re on {planName}</AlertTitle>
          <AlertDescription>Thanks! Your first report is a search away.</AlertDescription>
        </Alert>
      )}
      {params.checkout === "error" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Checkout didn&apos;t open</AlertTitle>
          <AlertDescription>
            Nothing was charged. Please try again in a moment. If it keeps
            happening, email {legal.contactEmail}.
          </AlertDescription>
        </Alert>
      )}
      {status === "past_due" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Your last payment didn&apos;t go through</AlertTitle>
          <AlertDescription>
            Update your card to keep your plan. We&apos;ll retry automatically.
          </AlertDescription>
        </Alert>
      )}
      {reason === BILLING_ERRORS.compareLimit && !atLimit && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Not enough reports left for this comparison</AlertTitle>
          <AlertDescription>
            Comparing two new addresses uses two reports, and you have{" "}
            {Math.max(0, reportsLimit - reportsUsed)} left. Nothing was used.
            Compare with a property you already have a report for (from the
            last 30 days), which is free
            {onStarter ? `, or switch to Pro for ${PLANS.pro.reports} reports a month.` : "."}
          </AlertDescription>
        </Alert>
      )}
      {(atLimit || reason === BILLING_ERRORS.limit) && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>You&apos;ve used this month&apos;s reports</AlertTitle>
          <AlertDescription>
            {resets ? `More on ${resets}.` : "More next month."}
            {onStarter ? ` Or switch to Pro for ${PLANS.pro.reports} reports a month.` : ""}
          </AlertDescription>
          {onStarter && (
            <AlertAction>
              <ManageButton label="Switch to Pro" />
            </AlertAction>
          )}
        </Alert>
      )}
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
          <Progress value={Math.min(100, (reportsUsed / reportsLimit) * 100)}>
            <ProgressLabel className="font-normal text-foreground/70">
              Reports this month
            </ProgressLabel>
            {/* Plain span: ProgressValue takes a function child, which can't
                cross from this Server Component into the client component. */}
            <span className="ml-auto text-sm text-muted-foreground tabular-nums">
              {Math.min(reportsUsed, reportsLimit)} of {reportsLimit}
            </span>
          </Progress>
          <ChatUsage used={chatUsed} limit={chatLimit} />
        </ItemContent>
        <ItemActions>
          <ManageButton />
        </ItemActions>
      </Item>
    </div>
  );
}

/**
 * AI chat in the open 4-hour window (it resets fully once the window
 * closes), or "Unlimited" on Pro.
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
 * Basic (no subscription): the free report and chat messages, and the way to
 * more (a plan).
 */
function BasicPanel({
  entitlement,
  params,
}: {
  entitlement: Entitlement;
  params: Record<string, string | string[] | undefined>;
}) {
  const {
    reportsUsed,
    reportsLimit,
    chatUsed,
    chatLimit,
    status,
  } = entitlement;
  const freeLeft = Math.max(0, reportsLimit - reportsUsed);
  const out = freeLeft === 0;
  const ended = status === "canceled" || status === "unpaid";

  return (
    <div className="grid gap-3">
      {params.checkout === "error" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Checkout didn&apos;t open</AlertTitle>
          <AlertDescription>
            Nothing was charged. Please try again in a moment. If it keeps
            happening, email {legal.contactEmail}.
          </AlertDescription>
        </Alert>
      )}
      {params.checkout === "success" && (
        <Alert>
          <CheckCircle2Icon />
          <AlertTitle>Payment received</AlertTitle>
          <AlertDescription>
            We&apos;re activating your plan. Refresh in a few seconds.
          </AlertDescription>
        </Alert>
      )}
      {ended && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Your plan has ended</AlertTitle>
          <AlertDescription>
            You&apos;re on Basic now. Choose a plan for monthly reports and AI
            chat.
          </AlertDescription>
        </Alert>
      )}
      {params.billing === BILLING_ERRORS.compareLimit && !out && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Not enough reports left for this comparison</AlertTitle>
          <AlertDescription>
            Comparing two new addresses uses two reports, and you have{" "}
            {freeLeft} left. Nothing was used. Choose a plan, or compare with
            a property you already have a report for (from the last 30 days),
            which is free.
          </AlertDescription>
        </Alert>
      )}
      {out && !ended && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>You&apos;ve used your free report</AlertTitle>
          <AlertDescription>
            Choose a plan for monthly reports and AI chat.
          </AlertDescription>
        </Alert>
      )}
      <Item variant="outline">
        <ItemContent className="gap-2">
          <ItemTitle>
            <Badge variant="secondary">Basic · Free</Badge>
            <span className="font-normal text-foreground/60">
              Try it with {reportsLimit} free report and AI chat
            </span>
          </ItemTitle>
          <Progress value={Math.min(100, (reportsUsed / reportsLimit) * 100)}>
            <ProgressLabel className="font-normal text-foreground/70">
              Free report
            </ProgressLabel>
            <span className="ml-auto text-sm text-muted-foreground tabular-nums">
              {Math.min(reportsUsed, reportsLimit)} of {reportsLimit} used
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
