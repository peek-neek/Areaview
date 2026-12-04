---
name: editorial-monochrome-design
description: Design system and build principles for a premium, editorial, black-and-white marketing site (first used on Saramoz Homes, a real estate agent's site). Use when designing or building a portfolio, agency, real estate, or personal-brand website in Next.js + Tailwind v4 + shadcn (Base UI) + Motion, or when asked for "the same look and feel" — square geometry, bracketed labels, oversized type, restrained motion, uncropped photography.
---

# Editorial Monochrome — Design Skill

A complete, reusable record of the design language, motion system, and build
rules behind a finished site. Copy the tokens, follow the principles, reuse the
patterns. Exact values are given so results match, not just resemble.

**Stack it was built on:** Next.js 16 (App Router), React 19, Tailwind CSS v4
(`@theme` tokens, no config file), shadcn/ui on Base UI (`style: base-nova`),
`motion` v14 (`motion/react`, `LazyMotion` + `m` components), lucide icons,
Geist font. Everything here translates to other stacks; the numbers are the point.

---

## 1. The feel, in one paragraph

Quiet confidence. A black-and-white editorial layout where huge, tightly-tracked
headlines do the talking, photography carries the colour, and every element has
square corners. Labels sit in brackets — `[ Listings ]`. Motion is slow, eased and
purposeful: things rise into place, never bounce. Nothing shouts, nothing is
cropped carelessly, nothing snaps. The site should feel like a printed magazine
that happens to move.

## 2. Core principles

1. **Monochrome UI, colourful content.** The interface is ink, paper and greys.
   Colour only comes from photos and video. Never add an accent colour to fix
   hierarchy — use size, weight and contrast instead.
2. **Square geometry.** No rounded corners on cards, buttons, chips, inputs or
   images (`rounded-none`, override shadcn defaults). The only circles allowed are
   a play button and avatars.
3. **Type is the hero.** Display text is enormous (`clamp(…, 6vw, …)`), medium
   weight, tracked tight (`-0.03em` to `-0.05em`), with leading ≈ 1.
4. **One signature label style:** `[ Label ]` in neutral grey above headings,
   stats and price blocks. Square bullets (`size-1.5` squares), never dots.
5. **Restraint in motion.** Opacity + translate only. Ease-out for reveals,
   ease-in-out for things that travel. Never scale text. Respect reduced motion.
6. **Never crop meaningful content.** Photos fill their frames *without* losing
   content (blurred-backdrop fit, §7). Decorative full-bleed backgrounds are the
   only exception.
7. **Every pixel loads on time.** Prioritise what's on screen, warm up what the
   visitor is about to see, defer the rest. No blank tiles, no popping images.
8. **Phone is a first-class layout,** not a squeezed desktop. Simplify grids,
   drop expensive media, render phone-first on the server.
9. **Honest, personal copy.** First person ("I", "my") for a solo professional.
   Every claim verifiable. No placeholder stats or fake testimonials in production.

---

## 3. Design tokens

### Colour

```css
/* app/globals.css — Tailwind v4 */
@theme inline {
  --color-ink: #0a0a0a;        /* text on light, dark sections, buttons */
  --color-ink-soft: #171717;   /* image wells on dark */
  --color-paper: #fafafa;      /* page background, text on dark */
  --color-sand: #f2efe9;       /* warm alternate section background */
  --color-sand-deep: #e8e5df;  /* image wells on sand */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
}
:root { --background: #fafafa; --foreground: #0a0a0a; }
::selection { background: var(--color-ink); color: var(--color-paper); }
```

| Role | Value |
|---|---|
| Body text on paper | `text-neutral-600` (long copy), `text-ink` (emphasis) |
| Labels / meta | `text-neutral-500` on light, `text-neutral-400` on dark |
| Hairlines | `border-black/10` on light, `border-white/10` on dark |
| Frosted chips | `bg-paper/90 backdrop-blur` (light), `bg-ink/75 backdrop-blur-md` (dark) |
| Overlays on photos | gradient `from-black/80 via-black/25 to-transparent` |

Section rhythm alternates **paper → sand → ink**, so you never need dividers.

### Typography (Geist Sans via `next/font`, variable `--font-sans`)

| Use | Classes |
|---|---|
| Page H1 (listing / article title) | `text-[clamp(2.5rem,6vw,5.5rem)] leading-[1.02] font-medium tracking-[-0.03em]` |
| Section title (SectionHeader) | `text-[clamp(2.5rem,6vw,5.5rem)] leading-[1.02] font-medium tracking-[-0.03em]` |
| Pinned section title | `text-[clamp(2.75rem,5.5vw,5rem)] leading-[1.02] tracking-[-0.03em]` |
| Giant statement ("FAQs") | `text-[clamp(4rem,14vw,12rem)] leading-[0.85] tracking-[-0.05em]` |
| CTA headline | `text-[clamp(2.75rem,7vw,6.5rem)] leading-[1] tracking-[-0.04em]` |
| Accordion row title | `text-[clamp(2rem,5vw,4.5rem)] leading-none tracking-[-0.03em]` |
| Block heading (h2 in pages) | `text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-medium tracking-tight` |
| Price / big number | `text-[clamp(1.75rem,3vw,2.75rem)] leading-none font-medium tracking-tight` |
| Lead paragraph | `text-xl md:text-2xl leading-snug font-medium text-ink` |
| Body | `text-lg leading-relaxed text-neutral-600` |
| Eyebrow label | `text-base text-neutral-500` rendered as `[ Label ]` |
| Index numbers | `(01)`, `(02)` — same size as the row title, `text-neutral-500` |
| Footer wordmark | `text-[11.8cqw] leading-[0.85] font-bold tracking-[-0.05em]` (container units — §10) |

Rules: headings are `font-medium` (500), not bold; only the logo/wordmark is bold.
Uppercase only for tiny tags (`tracking-[0.18em]`) and the logo. Use real
typographic characters (`&rsquo;`, `&mdash;`, `&middot;`, `&nbsp;` before units:
`27&nbsp;days`).

### Layout & spacing

```css
@layer components {
  .container-site { width: 100%; max-width: 90rem; margin-inline: auto;
                    padding-inline: clamp(1rem, 3vw, 2.5rem); }
  .section-gap    { padding-block: clamp(4.5rem, 9vw, 7.5rem); }
}
```

- Inner gaps scale with `clamp()` too: `mt-[clamp(4.5rem,9vw,7.5rem)]` between
  big blocks, `gap-[clamp(6rem,14vw,14rem)]` between listing cards.
- Hide the scrollbar but keep scrolling: `scrollbar-width: none` + `::-webkit-scrollbar { display: none }`.
- `body { overflow-x: clip }` (clip, not hidden — keeps `position: sticky` working).

### Easing & timing (the most important table here)

| Name | Curve | Use |
|---|---|---|
| `EASE` (expo-out) | `[0.16, 1, 0.3, 1]` | Reveals, menu, buttons, hover wipes — things *arriving* |
| `SLIDE_EASE` (ease-in-out) | `[0.4, 0, 0.2, 1]` | Things *travelling across the screen*: photo slides, header hide/show |
| `EASE_OUT_CUBIC` | `[0.33, 1, 0.68, 1]` | Smooth-scroll glide |

| Interaction | Duration |
|---|---|
| Scroll reveal (rise 80px + fade) | 1.0s, expo-out, stagger 0.2s |
| Headline character reveal | 0.6s per char, stagger 0.035s |
| Button hover wipe + rolling label | 0.7s, per-letter stagger 25ms |
| Header hide/show on scroll | 0.6s, ease-in-out |
| Photo viewer slide | 0.8s, ease-in-out |
| Menu: bar widen → panel open → cards | 0.7s / 0.7s (+0.2s) / cards at 0.55s + 0.08s each |
| Accordion open | 0.6s, expo-out (height + opacity), image settles from scale 1.15 over 1.2s |
| Hover image zoom (decorative only) | 0.7s, expo-out, `scale-105`–`110` |

**Never use expo-out for something that moves a long distance** — it covers 60%
of the distance in the first 10% of the time, which reads as a jump. That is what
ease-in-out is for.

### Image quality presets

```ts
export const QUALITY = 75        // content photos
export const HERO_QUALITY = 80   // the LCP image
export const LOW_QUALITY = 70    // decorative (menu card, cursor trail, wordmark)
```

Keep every `sizes` string in one shared `SIZES` object so prefetching and the page
request byte-identical URLs.

---

## 4. Signature components

### 4.1 Bracketed eyebrow + SectionHeader

Title left, summary right — the rhythm every section shares.

```tsx
<p className="mb-4 text-base text-neutral-500">[ {eyebrow} ]</p>
<SplitText lines={["What I", "Can Do for You"]} className="…section title…" />
<p className="max-w-md text-lg leading-relaxed text-neutral-600">{summary}</p>
// wrapper: flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-16
```

Titles are passed as an array of lines so line breaks are designed, not accidental.

### 4.2 AnimatedButton (the only primary button)

Square, `px-5 py-3 text-base font-medium`, label + small arrow (`ArrowUpRight`,
rotates 45° on hover). On hover a colour layer **wipes in from the left**
(`origin-left scale-x-0 → scale-x-100`, 0.7s expo-out) while the label **rolls up
letter by letter** (two stacked rows, 25ms stagger). Pure CSS, compositor-only.

| Tone | Base | Wipe | Hover text |
|---|---|---|---|
| `dark` | ink / paper text | neutral-700 | — |
| `light` | paper / ink text | neutral-700 | paper |
| `glass` | white/15 + backdrop-blur | white | ink |
| `ghost` | transparent | neutral-700 | — |

Rendered as `<a>` (works for anchors, `tel:`, `sms:`, `mailto:`). A `<span>` twin
(`AnimatedButtonLabel`) is used inside cards that are already links. Outlined
variant on light sections: `tone="light" className="border border-ink"`.
Never ship a plain hover-colour button next to these — users notice.

Core of the wipe + roll:

```tsx
<a className="group/btn relative inline-flex items-center gap-3 overflow-hidden px-5 py-3 …">
  <span aria-hidden className="absolute -inset-px origin-left scale-x-0 bg-neutral-700
        transition-transform duration-700 ease-out-expo group-hover/btn:scale-x-100" />
  <span className="relative"><RollingText>{label}</RollingText></span>
  <span className="relative transition-transform duration-700 ease-out-expo group-hover/btn:rotate-45">
    <ArrowUpRight className="size-4" />
  </span>
</a>
// RollingText: each char is inline-block with style={{"--d": `${i*25}ms`}};
// visible row: group-hover:-translate-y-full + fade; hidden row (absolute):
// translate-y-full → 0. Leaving row fades fast (250ms), arriving row fades over 700ms.
```

### 4.3 Status tag with a square bullet (+ "live" pulse)

```tsx
<Badge className="h-auto gap-2 rounded-none px-2.5 py-1 text-sm font-medium tracking-[0.18em] uppercase
                  bg-ink text-paper /* closed: SOLD, LEASED */">
  <span className="relative flex size-1.5">
    {live && <span className="absolute inset-0 bg-ink opacity-75 motion-safe:animate-ping" />}
    <span className="relative size-1.5 bg-paper" />
  </span>
  Sold
</Badge>
```

Dark tone = finished/closed. Light tone (`bg-paper/90 text-ink backdrop-blur`) =
available; add `live` so the square pulses. Square ping, not round — it matches
the bullets. Sits top-right of a photo, mirroring a location chip top-left.

### 4.4 Segmented filter (pinned, remembered)

Shadcn `ToggleGroup` (single select) styled square: frosted ink bar
`border border-white/15 bg-ink/75 p-1 backdrop-blur-md`, items `rounded-none!`,
selected item inverted to `aria-pressed:bg-paper aria-pressed:text-ink` with a
square bullet that fades in, counts in small grey `tabular-nums`. Disable options
with zero items. Pinned with `sticky top-3 md:top-4`, and it drops below the
floating header via a root data attribute
(`in-[[data-header=shown]]:top-[5.75rem]` with `transition-[top]`).
Persist the choice in `localStorage` through `useSyncExternalStore` (server
snapshot = default, so hydration never mismatches); fall back to "all" when the
saved filter is empty or the URL hash targets a card it would hide.

### 4.5 Stat rows and bullet lists

```tsx
// Stat: icon + [ Label ] left, value right, hairline below
<div className="flex items-center justify-between gap-4 border-b border-neutral-300 pb-3">
  <span className="flex items-center gap-2.5 text-neutral-500"><Icon className="size-4.5 stroke-[1.5]" />[ {label} ]</span>
  <span className="text-right font-medium">{value}</span>
</div>
// Bullet: square, aligned to the first line
<li className="flex gap-3"><span className="mt-[0.6em] size-1.5 shrink-0 bg-ink" /><span>{item}</span></li>
```

### 4.6 Header: floating bar, expanding menu, hides on scroll

- A centred ink bar `max-w-[65rem] bg-ink p-2`: menu icon (two left-aligned lines,
  long + short, merging into one) · wordmark · ghost "Contact" button.
- **Menu:** the bar widens to the full viewport (measure the header's content box
  at click time, not `innerWidth`), then a panel opens to three paper cards
  (links · services+contact · social + a portrait card with a CTA). Cards fade +
  rise with a stagger. Lock page scroll while open.
- **Headroom:** `position: fixed`; hide on scroll down, show on scroll up, always
  shown within 120px of the top, while the menu is open, and on keyboard focus.
  Ignore jitter under 6px. Animate `y: "-110%"` with the ease-in-out curve.

### 4.7 Pinned-title sections

A full-height sticky title (`sticky top-0 h-svh`) with the content scrolling up
over it, framed by 3-column guide lines (`grid-cols-3 border-x border-white/10`,
middle column also bordered). Works beautifully for listings/portfolio grids.
Cards sit in a staggered two-column layout: left column portrait 4:5, right
column alternating a wide 3:2 card and an inset (`md:ml-[15%]`) portrait.

### 4.8 Depth hero

Three layers in one object-cover box sharing the photo's coordinate system:
**sky photo → giant name → transparent cut-out of the skyline**, so the name
rises from *behind* the buildings. The photo and cut-out must always share the
identical transform or the buildings double. A compact contact card (portrait,
name, role, call button on a frosted strip) floats bottom-right on desktop, with
legal identification as a caption on its white border, never on the photo.

### 4.9 Other proven patterns

- **Accordion services list:** huge grey row titles that turn ink when open,
  `(01)` index on the right; open row shows a 16:10 image + copy + CTA.
- **Process steps:** stacked sticky cards, each pinning at the same offset while
  the next slides over it. Title row with `(01)` index, then summary · tall image ·
  bullet list.
- **Neighbourhood marquee:** infinite `translate3d` loop (40s), duplicated list,
  second copy `aria-hidden`, paused for reduced motion.
- **Cursor image trail** in the final CTA: images spawn along the cursor path and
  shrink away; imperative `animate()` on refs, no React state per mouse move;
  `data-no-trail` marks quiet zones (forms).
- **Showreel:** a 12-col grid of video tiles that starts zoomed (scale ≈3.25) on
  the centre tile and scrubs out with scroll (`useScroll` + `useSpring`), title
  letters rising and leaving in sequence.
- **Giant footer wordmark** with a photo painted into the letters (§10).

---

## 5. Motion system

### Building blocks

```tsx
const EASE = [0.16, 1, 0.3, 1] as const
const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" } as const

/** Fade + rise when the block's top crosses 90% of the viewport. */
export function Reveal({ children, className, delay = 0, y = 80 }) {
  return (
    <m.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
           viewport={VIEWPORT} transition={{ duration: 1, delay, ease: EASE }}>
      {children}
    </m.div>
  )
}
```

- `Stagger`: same, children 0.2s apart via `staggerChildren`.
- `SplitText`: headings split into per-character spans (plain DOM, animated by one
  `useAnimate` call — cheap for long headings). Default "slide": `x 40%→0, scale
  1.2→1, opacity`, 0.6s, 35ms stagger. Variant "mask": chars rise from a clip.
  The element keeps `aria-label` = full text; spans are `aria-hidden`. Use
  `trigger="load"` for above-the-fold titles.
- Wrap the app in `<LazyMotion features={domAnimation} strict>` +
  `<MotionConfig reducedMotion="user">` and only use `m.*` components.

### Rules (each one learned the hard way)

1. **Never animate `scale` on anything containing text.** Text is rasterised at
   the scaled size and visibly "snaps" sharp when the transform is removed. Use
   opacity + translate. To get a zoom feel, scale only the photo inside a clipped
   frame and let text sit above it, unscaled.
2. **Don't let content reflow during a container animation.** If a container
   animates its width (e.g. the menu bar widening), lay the content out at its
   *final* width from frame one and centre it (`relative left-1/2 -translate-x-1/2`
   + fixed width), letting `overflow-hidden` clip the edges while it grows.
3. **Sequence layers, don't fire them together:** photo fades in → overlay
   gradient eases in → headline rises → button rises (each ~0.15s apart).
4. **Direction-aware slides** for galleries: `custom={dir}` with variants
   `enter: x ±100%`, `exit: x ∓100%`, `AnimatePresence initial={false}`; opening
   (dir 0) fades instead of sliding.
5. **Ease-in-out for travel, expo-out for arrival** (§3).
6. **Respect reduced motion everywhere:** `MotionConfig reducedMotion="user"`,
   `motion-safe:` for CSS animations, instant scroll jumps.
7. **Measure, don't guess.** When something "flicks", log element rects/transforms
   per `requestAnimationFrame` in a headless browser; it shows exactly which
   property changes when.

### Smooth scrolling

A custom Motion-driven wheel glide (1s, ease-out-cubic) on fine pointers only;
skip it for pinch/horizontal/nested scroll areas (`data-native-scroll`), reduced
motion, and while an overlay sets `data-scroll-locked` on `<html>`. Native
`scroll-behavior` stays `auto` so it doesn't fight. Anchor links glide with the
same curve, then drop the `#hash` from the URL.

---

## 6. Interaction patterns worth reusing

- **Full-screen photo viewer** (shadcn Dialog): every photo opens large, whole and
  uncropped on `bg-ink/95`; ‹ › square controls, arrow keys (bind `onKeyDown` on
  the dialog — window listeners don't receive arrows while the dialog has focus),
  swipe (50px threshold), clickable square page markers (active one stretches to
  a short bar) plus a `[ 3 / 6 ]` counter at the bottom, title linking to the map,
  and real CTA buttons (Call / Text) beside the close. Expand-icon hint on hover;
  always visible on touch (`[@media(hover:none)]:opacity-100`).
- **Warm on intent:** start loading full-size viewer images on the first
  `pointerenter`/`pointerdown`/`focus` of any thumbnail, by rendering hidden
  copies with the *same* `sizes` and `quality` (same URLs → browser cache hit).
  Give the visible image `loading="eager" fetchPriority="high"`.
- **Pre-filled contact actions:** `tel:` links and `sms:+1…?&body=…` (the `?&body=`
  form works on iOS and Android) with a message naming the item the visitor is
  looking at — short, no prices: *"Hi Sara, I'm interested in 19 Nancy Court in
  Vaughan. Could you tell me more or set up a viewing?"*
- **Address headlines link to Google Maps:**
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
  new tab, plus a small "View on Google Maps ↗" line under the title so the
  affordance is visible. Mark every external link with ↗ and an `sr-only` note.
- **Contact form → branded email** with one-tap reply actions (call, text with a
  starter message, reply by email) for the site owner.

---

## 7. Imagery

### Never crop content: the blurred-backdrop fit

Frames keep their designed shapes, photos show whole, leftover space is filled by
a soft blurred copy of the same photo — free, because Next.js already inlines a
tiny blur placeholder for static imports.

```tsx
export function FittedImage({ src, alt, sizes, quality, preload, className, children }) {
  return (
    <span className={cn("relative block overflow-hidden", className /* e.g. aspect-4/5 */)}>
      {src.blurDataURL && (
        <span aria-hidden className="absolute inset-0 scale-125 bg-cover bg-center blur-2xl"
              style={{ backgroundImage: `url("${src.blurDataURL}")` }} />
      )}
      <Image src={src} alt={alt} fill preload={preload} sizes={sizes} quality={quality}
             placeholder="blur" className="object-contain" />
      {children /* tags, hover layers */}
    </span>
  )
}
```

Don't add hover zoom to content photos — zooming crops the edges.

### Decorative images may cover, but aim them

When a wide photo fills a tall frame, set a focus point per image
(`style={{ objectPosition: "68% center" }}`) so the people stay in view.

### Loading strategy

- `placeholder="blur"` on every static image.
- The hero / LCP image: `preload` (Next 16's replacement for `priority`).
- Idle-time prefetcher: after `load`, on `requestIdleCallback`, call
  `react-dom` `preload()` with `getImageProps()` srcsets for below-the-fold images,
  in scroll order; skip on `saveData`.
- **CSS backgrounds download immediately** — attach them only when near
  (`useInView`, margin `200% 0px`) and show a fallback colour until then.
- Use `getImageProps()` to get an optimised URL for CSS backgrounds instead of
  shipping the original file.

### Video

- **Encode H.264 (`avc1`), never ship HEVC/H.265** — Firefox can't play it and
  Chrome only sometimes, which shows up as blank tiles.
- Background loops: 720×1280, ~1.5–2 Mbps, video track only, fast-start
  (`moov` atom first). A 30 MB phone clip became 3.9 MB with no visible loss.
- Always set a `poster` (a frame exported from the clip) so a tile is never empty.
- `muted loop playsInline`, `preload="none"` until the section is ~1.5 screens
  away, then `preload="auto"` + `play()`; pause when far.
- On phones, hide desktop-only tiles and don't attach their `poster` or play them
  (hidden tiles download nothing). Render phone-first on the server
  (`useSyncExternalStore` server snapshot = phone).

### Stock photography

- Prefer free Unsplash photos (no attribution required, commercial use OK).
  Avoid "Unsplash+" (paid). Practical licence check: the free download URL
  (`/photos/<id>/download?force=true`) only works for free photos.
- Match people to the brand (e.g. a woman agent if the agent is a woman), avoid
  visible logos/brokerage signage, avoid regional mismatches (palm trees for a
  Canadian brand). Record photographers in a code comment anyway.
- Never present stock people as real clients, or stock homes as real listings.

---

## 8. Responsive rules

- Design phones as their own composition: a 5-tile video grid becomes the 3-tile
  middle column; a 3-up card grid becomes a swipeable carousel with square
  prev/next buttons; icon-only CTAs where a label won't fit (keep the `aria-label`).
- Size big type with `clamp()`; size type that must fit a box with container
  query units (`cqw`) — see §10.
- Fixed headers and sticky bars must account for each other (root data attribute).
- Test at 390, 768, 1440 and 1920 px. Wide screens expose overflow bugs.

---

## 9. Accessibility checklist

- Every animated heading keeps an `aria-label` with the full text.
- `sr-only` text for: external-link destinations, "Listed at" before struck-through
  prices, icon-only buttons, live result counts (`aria-live="polite"`).
- Visible `focus-visible` styles on every control (rings or outline-offset).
- Keyboard: Escape closes overlays, arrows move through galleries, Tab into a
  hidden header reveals it.
- Reduced motion honoured globally (§5).
- Decorative images `alt=""`; content images describe the place, not "image of".
- Don't rely on colour alone — status is text ("SOLD") plus shape.

---

## 10. Pitfalls and their fixes

| Symptom | Cause | Fix |
|---|---|---|
| Text flicks/snaps when an animation ends | `scale` on text | Animate opacity + translate only; scale photos inside clipped frames |
| Content "resizes with a flick" when a panel opens | Content reflows while its container width animates | Lay content out at final width from frame one, centre it, clip |
| Last letter of a giant wordmark cut off | Font sized by `vw`, but the word is ~8.26em wide and overflows its padded container | Make the wrapper `@container`, size text in `cqw` with ~2.5% spare (`text-[11.8cqw]`) |
| Hairline / darker box around photo-in-text | `mix-blend-multiply` ink layer over a photo, fractional-pixel edges | Use `bg-clip-text text-transparent` with the photo as background — nothing drawn outside the letters |
| Photo pops in behind overlay text | No placeholder on a lazily loaded image | `placeholder="blur"` + fade overlay separately |
| Blank video tiles | HEVC clips, huge files, no poster, late loading | H.264, ~2 Mbps, posters, start buffering 1.5 screens early |
| Gallery slide feels like a jump | Expo-out curve on travel | Ease-in-out `[0.4,0,0.2,1]` ~0.8s; preload neighbours |
| Arrow keys don't work in a dialog | Dialog contains focus; window listener never fires | `onKeyDown` on the dialog content |
| Hydration mismatch from `localStorage` / media queries | Reading browser state during render | `useSyncExternalStore` with a server snapshot |
| Header covers a pinned bar | Two fixed/sticky layers unaware of each other | Header sets `data-header="shown"` on `<html>`; bar offsets with `in-[[data-header=shown]]:` |
| Dev route 404s after adding a static page | `dynamicParams = false` + cached static params | Touch the page/data file and reload |
| Formatter rewrote 40 unrelated files | Running prettier on whole folders | Format only the files you changed |

---

## 11. Content & voice

- Solo professional → first person throughout ("I work with every client myself").
  Keep the name in labels where it identifies them ("Meet Sara Mozafari", SEO titles).
- Short, plain sentences; concrete specifics over adjectives; no hype.
- Section copy pattern: bracket label · 2–4 line headline written as lines ·
  one-sentence summary · body in `text-neutral-600`.
- Results phrased as facts: `[ Sold at 104% of asking in 27 days ]`; strike the
  list price only when it differs from the sale price.
- Placeholder content (stats, testimonials, addresses) is flagged in code and
  hidden before launch — never shipped as if real.

### Regulated industries (real estate, finance, legal, health)

Look up the regulator's advertising rules before launch. For Ontario real estate
(RECO Bulletins 5.1–5.4) that meant: brokerage name exactly as registered with
"Brokerage", clearly and prominently on every page; the agent's registered name +
a permitted title ("Real Estate Agent"); verifiable claims with their basis;
written, dated consent before advertising a sale/price or using another
brokerage's photos; buyer-side deals labelled as such ("I represented the buyer");
external links clearly marked. Keep identification in **one** config value so it
updates site-wide, and put it in the footer, near the person's name, and on every
detail page.

---

## 12. Engineering conventions

- Tokens live in `@theme` in `globals.css`; no Tailwind config file.
- Shared site content in one typed data module (`lib/site-data.ts`): brand,
  navigation, listings, services, process, FAQs, posts. Pages read from it;
  adding a listing or post is editing an array.
- Use shadcn components (Base UI) and restyle them square; extend with `tone` /
  `live`-style props instead of forking.
- `cn()` (tailwind-merge) for overrides; `!` suffix (`rounded-none!`) only when a
  library applies variant-specific classes you can't merge away.
- Literal Tailwind class strings (no string-building) so the compiler sees them;
  store per-item layout classes in arrays (`TILE_CLASSES`).
- JSX text uses HTML entities for quotes/apostrophes (`&rsquo;`, `&ldquo;`).
- Client components only where interaction needs them; pass server-rendered
  children into client wrappers (e.g. a photo viewer around a server page).
- Verify visually: headless Chrome over CDP for screenshots, per-frame geometry
  logs, network checks (`performance.getEntriesByType('resource')`). Report what
  was measured, not what should happen.

---

## 13. Quick-start checklist for the next project

1. Paste the tokens (§3) and the `.container-site` / `.section-gap` utilities.
2. Install shadcn (Base UI), `motion`, lucide; add `MotionProvider`
   (`LazyMotion` + `MotionConfig reducedMotion="user"`).
3. Build the primitives first: `Reveal`, `Stagger`, `SplitText`, `AnimatedButton`,
   `SectionHeader`, `FittedImage`, status tag, bracket label.
4. Set the shared `SIZES` + quality constants; add the idle-time prefetcher.
5. Header (floating bar → full-width menu, headroom) and footer (identification +
   container-sized wordmark).
6. Compose sections in the paper → sand → ink rhythm.
7. Before launch: real content only, regulator check, reduced-motion pass,
   390/768/1440/1920 screenshots, H.264 media, no blank tiles, no cropped faces.
