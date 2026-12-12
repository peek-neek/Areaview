// Shared card surface for the report dashboard (Apple-widget style, square
// corners): always a white background plus a soft lift. Kept in TS rather
// than a CSS @utility so it never depends on globals.css being reloaded.

/**
 * White card surface with a soft shadow. Flat in calculator images
 * (data-exporting, calc-export.tsx): Safari draws the blurred shadow as solid
 * grey bands when it renders the picture through SVG, joining the cards
 * together. The outline ring stays.
 */
export const WIDGET =
  "bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_30px_-14px_rgb(0_0_0/0.16)] ring-1 ring-foreground/[0.045] dark:ring-foreground/[0.08] [[data-exporting]_&]:shadow-none";

/** Selected card: a crisp outline on top of the shadow. */
export const WIDGET_SELECTED = "ring-2 ring-foreground";
