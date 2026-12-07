"use client";

import { useEffect } from "react";
import { clearOverviewPrefs } from "@/components/globals/dashboard/overview-prefs";

/**
 * On the sign-up page: a new account has no reports, so the dashboard
 * shouldn't show the last account's overview skeleton (which would then
 * vanish). Renders nothing.
 */
export function ForgetDashboard() {
  useEffect(() => clearOverviewPrefs(), []);
  return null;
}
