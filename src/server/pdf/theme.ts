import path from "node:path";
import { Font, StyleSheet } from "@react-pdf/renderer";

// Inter, as in the app. Files live next to this module and are traced into
// the PDF route's bundle (next.config.ts, outputFileTracingIncludes).
const FONT_DIR = path.join(process.cwd(), "src/server/pdf/fonts");
let registered = false;
export function registerFonts() {
  if (registered) return;
  registered = true;
  Font.register({
    family: "Inter",
    fonts: [400, 500, 600, 700].map((fontWeight) => ({
      src: path.join(FONT_DIR, `Inter-${fontWeight}.ttf`),
      fontWeight,
    })),
  });
  // Never break words with hyphens: addresses and names must stay whole.
  Font.registerHyphenationCallback((word) => [word]);
}

/** Warm neutrals and the app's red, used sparingly. */
const LIGHT = {
  ink: "#1c1917",
  body: "#44403c",
  muted: "#78716c",
  faint: "#a8a29e",
  line: "#e7e5e4",
  wash: "#f6f5f4",
  accent: "#c4161c",
  good: "#16a34a",
  warn: "#d97706",
  /** Text and rings on a coloured fill: white in both themes. */
  white: "#ffffff",
  /** The page and cards. */
  surface: "#ffffff",
  /** The home's marker on the maps: dark in both themes, white-ringed. */
  pin: "#1c1917",
  /** Chart neutrals: the comparison bar, bar tracks, grid lines. */
  compare: "#c9c5c1",
  track: "#eeecea",
  grid: "#e7e5e4",
};

export type Palette = typeof LIGHT;

/** The same roles for a dark PDF: light text on warm near-black. */
const DARK: Palette = {
  ink: "#f5f5f4",
  body: "#d6d3d1",
  muted: "#a8a29e",
  faint: "#78716c",
  line: "#3a3633",
  wash: "#292524",
  accent: "#ef4444",
  good: "#22c55e",
  warn: "#f59e0b",
  white: "#ffffff",
  surface: "#1c1917",
  pin: "#1c1917",
  compare: "#57534e",
  track: "#34302d",
  grid: "#3a3633",
};

export type PdfTheme = "light" | "dark";

/*
 * Light or dark PDF. Route handlers can't use React context (see
 * renderReportPdf), so the theme is module state: `C`, `s` and every other
 * `themed` value read the current theme's variant. `withPdfTheme` sets it
 * around a render, letting renders of the same theme run side by side and
 * holding a render of the other theme until they finish, so a page never
 * mixes the two.
 */
let current: PdfTheme = "light";
let active = 0;
const waiting: { theme: PdfTheme; resolve: () => void }[] = [];

export async function withPdfTheme<T>(theme: PdfTheme, render: () => Promise<T>) {
  // Queue behind anyone already waiting, so neither theme can starve.
  if (waiting.length === 0 && (active === 0 || current === theme)) {
    current = theme;
    active++;
  } else {
    await new Promise<void>((resolve) => waiting.push({ theme, resolve }));
  }
  try {
    return await render();
  } finally {
    active--;
    if (active === 0 && waiting.length > 0) {
      // Switch to the first waiter's theme and let everyone waiting for it in.
      current = waiting[0]!.theme;
      for (let i = 0; i < waiting.length; ) {
        if (waiting[i]!.theme === current) {
          active++;
          waiting.splice(i, 1)[0]!.resolve();
        } else i++;
      }
    }
  }
}

/**
 * A value with a light and a dark variant (both made once, up front), read
 * through to the current theme's. For colours, styles and anything else a
 * module builds from the palette at load time.
 */
export function themed<T extends object>(make: (c: Palette) => T): T {
  const variants = { light: make(LIGHT), dark: make(DARK) };
  return new Proxy(variants.light, {
    get: (_, key) => Reflect.get(variants[current], key),
    has: (_, key) => Reflect.has(variants[current], key),
    ownKeys: () => Reflect.ownKeys(variants[current]),
    getOwnPropertyDescriptor: (_, key) =>
      Reflect.getOwnPropertyDescriptor(variants[current], key),
  });
}

/** The palette of the PDF being rendered. */
export const C = themed((c) => c);

/** US Letter, the Ontario standard. */
export const PAGE = {
  size: "LETTER" as const,
  margin: 44,
  top: 58,
  bottom: 66,
  /** Width inside the margins: 612 − 2 × 44. */
  content: 524,
};

export const s = themed((C) =>
  StyleSheet.create({
  page: {
    fontFamily: "Inter",
    fontSize: 9,
    lineHeight: 1.45,
    color: C.body,
    backgroundColor: C.surface,
    paddingTop: PAGE.top,
    paddingBottom: PAGE.bottom,
    paddingHorizontal: PAGE.margin,
  },
  runningHeader: {
    position: "absolute",
    top: 24,
    left: PAGE.margin,
    right: PAGE.margin,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: C.faint,
  },
  footer: {
    position: "absolute",
    bottom: 22,
    left: PAGE.margin,
    right: PAGE.margin,
    height: 28,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  /** Bottom left of every page: Areaview's brand, or the Pro agent's. */
  brandSlot: { width: 300, height: 28 },
  pageNumber: { fontSize: 7.5, color: C.faint },

  eyebrow: {
    fontSize: 7.5,
    fontWeight: 600,
    color: C.accent,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  h1: {
    fontSize: 22,
    fontWeight: 700,
    color: C.ink,
    lineHeight: 1.2,
    marginTop: 4,
  },
  lede: { fontSize: 10, color: C.muted, marginTop: 4, lineHeight: 1.5 },
  h2: {
    fontSize: 12,
    fontWeight: 600,
    color: C.ink,
    marginTop: 18,
    marginBottom: 6,
  },
  h3: { fontSize: 10, fontWeight: 600, color: C.ink, marginBottom: 3 },
  p: { fontSize: 9, lineHeight: 1.55, color: C.body },
  small: { fontSize: 7.5, color: C.muted, lineHeight: 1.45 },
  strong: { fontWeight: 600, color: C.ink },
  card: {
    borderWidth: 1,
    borderColor: C.line,
    padding: 10,
  },
  row: { flexDirection: "row" },
  }),
);
