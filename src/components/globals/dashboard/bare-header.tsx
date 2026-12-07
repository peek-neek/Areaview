"use client";

/**
 * For a page's @nav slot outside a report (dashboard home, calculators,
 * analytics): no header title, and the header pieces marked
 * `data-report-only` (the separators and the walk / car switch) hidden,
 * which leaves room for the name beside the phone logo. A stylesheet, so
 * it's right from the first paint.
 *
 * With Cache Components, Next keeps a page it navigates away from in the
 * DOM (hidden by <Activity>), so a CSS `:has(marker)` would still match on
 * the next page. Instead the stylesheet switches itself off when hidden: the
 * ref's cleanup runs then, and the ref runs again when it's shown.
 */
export function BareHeader() {
  return (
    <style
      ref={(style) => {
        if (style) style.media = "";
        return () => {
          if (style) style.media = "not all";
        };
      }}
    >
      {`[data-slot="dashboard-header"] [data-report-only]{display:none}
[data-slot="dashboard-header"] [data-mobile-logo]>[data-slot="wordmark"]{display:inline}`}
    </style>
  );
}
