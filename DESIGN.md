---
name: Reservity
description: AI-powered reservations and customer-service platform — dark, indigo + emerald, technical-confident
colors:
  primary: "#818cf8"
  primary-hover: "#6366f1"
  primary-dark: "#4f46e5"
  confirm: "#34d399"
  signal-amber: "#f59e0b"
  icon-blue: "#60a5fa"
  icon-orange: "#fb923c"
  icon-purple: "#a78bfa"
  void: "#07070e"
  surface: "#0d0d16"
  elevated: "#12121e"
  muted: "#16162a"
  subtle: "#1a1a32"
  ink: "#e2e8f0"
  ink-muted: "#94a3b8"
  ink-dim: "#64748b"
  hairline: "rgba(255,255,255,0.06)"
  hairline-hover: "rgba(255,255,255,0.10)"
typography:
  display:
    fontFamily: "Bricolage Grotesque, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(2.4rem, 6vw, 4.75rem)"
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(1.9rem, 3.5vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    letterSpacing: "0.04em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  full: "9999px"
spacing:
  sm: "0.6rem"
  md: "1rem"
  lg: "2rem"
  xl: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.primary-hover}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
    padding: "0.7rem 1.6rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-dark}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.full}"
  input-field:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.65rem 0.85rem"
---

# Design System: Reservity — Dark Vanguard

## 1. Overview

**Creative North Star: "Dark Vanguard"**

This is the name the project's own stylesheet already gives itself (`style.css` header comment), and it's accurate: a dark-mode B2B SaaS system where indigo carries authority and emerald carries confirmation. The voice is a capable technical cofounder, not a salesperson — informal "tú" Spanish, short declarative sentences, zero filler ("Elevate", "Seamless", "unleash"). Reservity sells automation for businesses that live on WhatsApp and reservations, so the system should feel operational and alive (a live chat mockup, a pulsing "IA activa" dot, real confirmation toasts) rather than abstractly decorative.

This system explicitly rejects: a form that feels bolted onto the brand rather than grown from it (mismatched fonts, a different card language, generic glow-blob backgrounds copy-pasted per client); the generic AI-wizard-form look (centered card, symmetric purple-blue glow, every screen identical); decorative gradient text used as a crutch for visual interest instead of real hierarchy and spacing.

**Key Characteristics:**
- Near-black void background with four layered surface steps, not pure `#000`.
- One primary hue (indigo) for action and focus, one secondary hue (emerald) reserved for confirmation/success/"live" states — never used interchangeably.
- Pill-shaped buttons, soft-radius cards (12–14px), hairline 1px borders instead of heavy drop shadows for most separation.
- Display type is heavy and tight (Bricolage Grotesque, -0.03em tracking); body type is calm and loose (Figtree, 1.75 line-height).
- Ambient blurred glows are atmosphere, used once or twice per screen at most — never the default way to fill empty space.

## 2. Colors

A near-black base with exactly two hues doing real work: indigo for action, emerald for "this succeeded." Everything else is neutral or a rare icon-variety accent.

### Primary
- **Vanguard Indigo** (#818cf8): primary buttons, focus rings, active states, links, the logo mark. Used as a gradient stop (`#6366f1 → #818cf8`) on filled buttons and the logo glyph, almost never as flat fill on large surfaces.
- **Indigo Hover** (#6366f1) / **Indigo Deep** (#4f46e5): hover and active states for primary actions; the deep tone also anchors the final CTA banner background gradient.

### Secondary
- **Confirm Emerald** (#34d399): reserved exclusively for "this is working / this succeeded" — the AI-active pulse dot, confirmation toasts, checkmarks in pricing lists. Never used as a generic decorative accent.

### Tertiary (icon variety only)
- **Signal Amber** (#f59e0b), **Sky** (#60a5fa), **Ember Orange** (#fb923c), **Orchid Purple** (#a78bfa): used only to differentiate icon chips in multi-item lists (feature rows, step icons) so six features don't all read as "the same indigo box." Never used for text, buttons, or borders.

### Neutral
- **Void** (#07070e): page background.
- **Surface** (#0d0d16): first elevation step — section backgrounds that need to read as "behind" the page (clients strip, integrations, footer).
- **Elevated** (#12121e): cards, the chat mockup, inputs' resting background.
- **Muted** (#16162a) / **Subtle** (#1a1a32): form field backgrounds, hover backgrounds, deepest layering step.
- **Ink** (#e2e8f0): primary text. **Ink Muted** (#94a3b8): body copy, descriptions. **Ink Dim** (#64748b): tertiary labels, placeholders, timestamps.
- **Hairline** (rgba(255,255,255,0.06)) / **Hairline Hover** (rgba(255,255,255,0.10)): the only border treatment in the system.

### Named Rules
**The Two-Hue Rule.** Indigo means "act on this." Emerald means "this succeeded." No third color is ever load-bearing for meaning — amber/blue/orange/purple exist only to tell icons apart in a list, never as text, button, or status color.

**The No-Pure-Black Rule.** Background is `#07070e`, never `#000`. Every elevation step is a measured lighten of the same near-black, not a jump to gray.

## 3. Typography

**Display Font:** Bricolage Grotesque (with -apple-system, BlinkMacSystemFont fallback)
**Body Font:** Figtree (with -apple-system, BlinkMacSystemFont fallback)

**Character:** A grotesque display face with enough personality to feel designed, paired with a humanist sans body face that stays out of the way at long reading lengths (the registration form, the FAQ answers, the onboarding questionnaire). The pairing is contrast-by-role, not contrast-by-shape — both are sans, but display is heavy/tight and body is calm/loose, so the two never compete.

### Hierarchy
- **Display** (800, `clamp(2.4rem, 6vw, 4.75rem)`, line-height 1.06, -0.03em): hero headline only.
- **Title** (700, `clamp(1.9rem, 3.5vw, 2.75rem)`, line-height 1.1, -0.025em): section headers, modal headers, major step titles.
- **Headline-sm** (700, 1.1–1.2rem, -0.02em): card titles, feature titles, question text in long forms.
- **Body** (400, 1rem, line-height 1.75): paragraph copy. Cap measure at ~65ch (`.hero-desc`, `.section-header p` already do this via `max-width`).
- **Label** (600, 0.8rem, 0.04em tracking): form field labels, nav links, badges. Sentence case by default; uppercase is reserved for the rare pill badge (`.hero-badge`, `.section-badge`), not for every label.

### Named Rules
**The Sentence-Case Rule.** Uppercase tracked text is reserved for pill-shaped badges (max one or two per screen). Field labels, button text, and question text are sentence case — uppercase-everywhere is the generic-AI tell this system avoids.

## 4. Elevation

Mostly flat. Depth comes from the four-step neutral ladder (void → surface → elevated → muted/subtle) and 1px hairline borders, not from drop shadows. Shadows exist but are reserved for things that genuinely float above the page: modals, the hero chat mockup, floating toast notifications. A resting card (price card, feature row) has no shadow at all until it's hovered.

### Shadow Vocabulary
- **shadow-sm** (`0 2px 8px rgba(0,0,0,0.4)`): subtle lift on hover for inline elements.
- **shadow-md** (`0 8px 24px rgba(0,0,0,0.5)`): card hover state, floating stat chips.
- **shadow-lg** (`0 20px 50px rgba(0,0,0,0.6)`): modal, hero mockup card at rest.
- **shadow-xl** (`0 40px 80px rgba(0,0,0,0.7)`): the hero mockup card's outer glow combined with a tinted indigo shadow (`0 0 40px rgba(99,102,241,0.08)`) — shadows take on the hue of what they're under, never pure black alone at this scale.

### Named Rules
**The Earned-Shadow Rule.** A shadow only appears when an element is meant to feel like it's above the page (modal, toast, hovered card, the one hero mockup). Static, resting content stays flat and uses border + background-step for separation instead.

## 5. Components

### Buttons
- **Shape:** full pill (`border-radius: 9999px`), min-height 44px for tap targets.
- **Primary:** gradient fill `linear-gradient(135deg, #6366f1, #818cf8)`, white text, `box-shadow: 0 4px 14px rgba(99,102,241,0.3)` at rest.
- **Hover/Focus:** primary darkens to `linear-gradient(135deg, #4f46e5, #6366f1)`, lifts `translateY(-1px)`, shadow intensifies; focus-visible gets a 2px solid indigo outline with 2px offset.
- **Ghost:** transparent, hairline border, ink-muted text; hover fills `rgba(255,255,255,0.04)` and text promotes to ink.
- **Outline:** transparent, indigo border at 35% opacity, indigo text; hover fills `--primary-light` and adds a soft indigo glow.

### Chips (`.reg-chip`, the business-type picker on the registration modal)
- **Style:** transparent background, hairline border, ink-muted text, `border-radius: 6px` (sm, not full — chips are squarer than buttons in this system).
- **State:** `.active` gets indigo border + `--primary-light` background + indigo text. This is the system's existing precedent for "pick one of many options" — the form's business-type selector should read as a sibling of this pattern, not a different invention.

### Cards / Containers
- **Corner Style:** 12–14px (lg/xl), never the 24px+ over-rounded look.
- **Background:** `elevated` (#12121e) on a `void` or `surface` page background.
- **Shadow Strategy:** none at rest; `shadow-md` + 1px border-color shift to `hairline-hover` on hover; `translateY(-3px)`.
- **Border:** 1px hairline always present, even on hover (color shifts, width never grows past 1px — no border thickening as an "emphasis" trick).

### Inputs / Fields (`.reg-field input/select`, the closest existing form precedent)
- **Style:** background `muted` (#16162a), 1px hairline border, `border-radius: 10px` (md), padding `0.65rem 0.85rem`.
- **Focus:** border becomes indigo, `box-shadow: 0 0 0 3px rgba(99,102,241,0.18)` (the glow token), no layout shift.
- **Label:** sentence case, 0.82rem, ink-muted, sits above the field with 0.4rem gap.

### Navigation
- Sticky top bar, transparent until scroll then `rgba(7,7,14,0.88)` + blur; active/current states use indigo text over a soft indigo background pill, never an underline.

## 6. Do's and Don'ts

### Do:
- **Do** reuse the registration modal's field/chip/label vocabulary (`.reg-field`, `.reg-chip`) as the starting point for any new form component — it's the brand's own existing form language, not a generic one.
- **Do** use Bricolage Grotesque for question/section titles and Figtree for body copy, matching the landing page exactly (the current form uses plain `Inter`, which is the inconsistency to fix).
- **Do** let progress through a long form be legible through real information (section name, count, a filled bar) rather than decoration.
- **Do** keep emerald exclusively for confirmation/success moments (a submitted answer, a completed section, the final success screen) so it keeps its meaning.

### Don't:
- **Don't** center every screen in an identical card with symmetric purple glow blobs behind it — that is the generic-AI-wizard look this redesign exists to remove, and it's what the current `form/quiz` does on every single screen.
- **Don't** use `.gradient-text` (background-clip gradient) as a default heading treatment. The brand uses it sparingly today (the "AI" logo suffix, one hero word) as a specific mark, not as "how headings look" — the current form overuses it on every section's `<h2>` and on the success screen, which dilutes it into decoration.
- **Don't** introduce a new uppercase tracked "kicker" label above every question or every section — one progress indicator per question is enough; stacking a badge-style eyebrow on top of it too is the AI-scaffold tell.
- **Don't** invent a new shadow/border/radius scale for the form. Pull `--radius-md/lg/xl`, `--shadow-*`, and the hairline border values directly from the landing page's tokens.
- **Don't** make every question's layout identical regardless of content — a yes/no question, a schedule grid, and a 10-FAQ textarea are different shapes of content and can occupy the screen differently.
