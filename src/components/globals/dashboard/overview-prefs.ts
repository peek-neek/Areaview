/**
 * What the dashboard overview looked like last time, in this browser: whether
 * the agent has any reports (so a skeleton is worth showing at all) and
 * whether each section was open. Mirrored onto <html> as data attributes, so
 * the server-rendered skeleton can take the right shape with CSS before the
 * page paints (the server can't read localStorage):
 *
 *   data-overview="1"                   has reports: show the skeleton
 *   data-overview-analytics="closed"    Analytics collapsed
 *   data-overview-latest="closed"       Latest reports collapsed
 *
 * The inline script sets them on every full page load (sign-up included);
 * `syncOverviewAttrs` keeps them current after that.
 */

export const OVERVIEW_KEYS = {
  range: "areaview:dashboard-range",
  analyticsOpen: "areaview:dashboard-analytics-open",
  latestOpen: "areaview:dashboard-latest-open",
  /** "1" once the overview has shown reports, "0" when there were none. */
  hasReports: "areaview:dashboard-has-reports",
} as const;

const body = `var d=document.documentElement,s=localStorage;
if(s.getItem(${JSON.stringify(OVERVIEW_KEYS.hasReports)})==="1")d.setAttribute("data-overview","1");else d.removeAttribute("data-overview");
if(s.getItem(${JSON.stringify(OVERVIEW_KEYS.analyticsOpen)})==="0")d.setAttribute("data-overview-analytics","closed");else d.removeAttribute("data-overview-analytics");
if(s.getItem(${JSON.stringify(OVERVIEW_KEYS.latestOpen)})==="0")d.setAttribute("data-overview-latest","closed");else d.removeAttribute("data-overview-latest");`;

/** For <InlineScript> in the root layout (runs before first paint). */
export const OVERVIEW_PREFS_SCRIPT = `(function(){try{${body}}catch(e){}})()`;

/** Re-applies the attributes after a stored value changes (same as the script). */
export function syncOverviewAttrs() {
  try {
    const html = document.documentElement;
    const set = (name: string, on: boolean, value: string) =>
      on ? html.setAttribute(name, value) : html.removeAttribute(name);
    set("data-overview", localStorage.getItem(OVERVIEW_KEYS.hasReports) === "1", "1");
    set(
      "data-overview-analytics",
      localStorage.getItem(OVERVIEW_KEYS.analyticsOpen) === "0",
      "closed",
    );
    set(
      "data-overview-latest",
      localStorage.getItem(OVERVIEW_KEYS.latestOpen) === "0",
      "closed",
    );
  } catch {
    // Storage blocked: the skeleton just stays hidden.
  }
}

/** Forget the last account's overview (a different agent may sign in next). */
export function clearOverviewPrefs() {
  try {
    localStorage.removeItem(OVERVIEW_KEYS.hasReports);
  } catch {}
  document.documentElement.removeAttribute("data-overview");
}
