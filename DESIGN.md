---
name: Factory Product Code Validator
description: ITC's factory QC tool. Precise and calm, with a single expressive moment: the inked verdict stamp.
colors:
  itc-navy: "#1B3361"
  itc-navy-pressed: "#15294E"
  itc-navy-deep: "#0C1830"
  itc-navy-mid: "#2C4B82"
  itc-navy-mist: "#EEF2F8"
  itc-navy-haze: "#D7E0EE"
  page: "#F4F6FA"
  surface: "#FFFFFF"
  ink: "#0F172A"
  ink-soft: "#334155"
  ink-muted: "#5A6A80"
  rule: "#E2E8F0"
  rule-strong: "#CBD5E1"
  pass-ink: "#047857"
  pass-wash: "#ECFDF5"
  fail-ink: "#B91C1C"
  fail-wash: "#FEF2F2"
  caution-ink: "#B45309"
  caution-wash: "#FFFBEB"
  graphite-page: "#14171C"
  graphite-surface: "#1E222A"
  graphite-raised: "#262B34"
  graphite-rule: "#2E343F"
  graphite-ink: "#F1F3F6"
  graphite-ink-muted: "#9BA4B3"
  graphite-primary: "#3B6FD4"
  graphite-accent-ink: "#9CC0FF"
  graphite-ring: "#5B8DEF"
  graphite-fail-ink: "#FF9090"
typography:
  title:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.25
  eyebrow:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.14em"
  stamp:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.18em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.6
    letterSpacing: "0.02em"
rounded:
  chip: "4px"
  control: "8px"
  card: "12px"
  dialog: "16px"
  stamp: "10px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.itc-navy}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.itc-navy-pressed}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
    height: "44px"
  button-danger-soft:
    backgroundColor: "{colors.fail-wash}"
    textColor: "{colors.fail-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "24px"
  status-badge-pass:
    backgroundColor: "{colors.pass-wash}"
    textColor: "{colors.pass-ink}"
    typography: "{typography.eyebrow}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  status-badge-fail:
    backgroundColor: "{colors.fail-wash}"
    textColor: "{colors.fail-ink}"
    typography: "{typography.eyebrow}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  verdict-stamp-pass:
    textColor: "{colors.pass-ink}"
    typography: "{typography.stamp}"
    rounded: "{rounded.stamp}"
    padding: "8px 15px"
  verdict-stamp-fail:
    textColor: "{colors.fail-ink}"
    typography: "{typography.stamp}"
    rounded: "{rounded.stamp}"
    padding: "8px 15px"
---

# Design System: Factory Product Code Validator

## Overview

**Creative North Star: "The Inspector's Tag"**

This is a working tool for people checking printed codes on a factory floor, on a phone, often in bad light. It borrows its character from the paperwork of inspection: stencilled instrument tags for labels, a typewriter-steady mono face for every printed code, and one rubber stamp that says PASSED or FAILED. Everything else stays out of the way. The tone is precise, calm and trustworthy: closer to a well-kept calibration certificate than to a dashboard.

The brand is ITC's deep navy, used as an ink rather than a decoration. It carries the primary action, the active tab and the logo, and nothing else is allowed to be loud. Surfaces are white cards on a pale cool page in light mode, and stepped graphite layers (never pure black) in dark mode. Depth is quiet: hairline borders and soft neutral shadows. The only expressive moment in the product is the verdict stamp in the result dialog, which lands with a short press. Its motion is the one animation that is allowed to draw the eye.

The printed code is the hero. Codes, dates, barcodes and counts are set in JetBrains Mono with tabular figures so columns of them align and so the character-by-character comparison against the master format can be read at a glance. Sans type carries everything people read as words.

**Key Characteristics:**
- Navy-as-ink on cool neutrals, with a separate graphite theme that keeps the same hierarchy.
- Mono for data and instrument labels, Plus Jakarta Sans for language.
- One expressive element (the stamp); every other state change is a short, plain fade or slide.
- Pass and fail are always carried by text and shape as well as colour.
- 44px touch targets on phones, 11px as the smallest text anywhere.

## Colors

A restrained palette: one navy, a family of cool greys, and three status hues that only ever mean pass, fail or caution.

### Primary
- **ITC Navy** (#1B3361): the brand colour, taken from the logo mark. Primary buttons, the active navigation tab and its indicator, and text links.
- **Pressed Navy** (#15294E): hover and pressed states, and the colour of emphasised eyebrows.
- **Deep Navy** (#0C1830): the dark end of the ramp, used in the login brand panel; also the base colour of every neutral shadow.
- **Mid Navy** (#2C4B82) and **Mist** (#EEF2F8) / **Haze** (#D7E0EE): the ring and the soft tints for selected rows, avatars and drop-zone hover. The full 50-950 ramp is defined in `index.html` under the Tailwind `blue` name so existing `blue-*` classes render on-brand.

### Secondary
- **Pass Green** (#047857 on #ECFDF5): the passed state, in badges, the stamp and matched glyphs in the code comparison.
- **Fail Red** (#B91C1C on #FEF2F2): the failed state and destructive actions, in badges, the stamp, mismatched glyphs and failed record borders.
- **Caution Amber** (#B45309 on #FFFBEB): the "Local OCR" fallback engine chip, and the selected format character in the product form's editable format.

### Neutral
- **Cool Page** (#F4F6FA): the page background in light mode. White cards sit on it.
- **Ink** (#0F172A), **Soft Ink** (#334155): headings and body. **Muted Ink** (#5A6A80) is the lightest text colour allowed: labels, captions, placeholders. It is the Tailwind `slate-500` slot, deliberately darkened a few percent so it passes 4.5:1 on the page background as well as on white.
- **Hairline** (#E2E8F0) and **Strong Hairline** (#CBD5E1): dividers and control borders.
- **Graphite theme:** page #14171C, cards #1E222A, raised/inputs #262B34, hairline #2E343F, text #F1F3F6, muted text #9BA4B3. The primary button lifts to a brighter blue (#3B6FD4) and navy text becomes #9CC0FF so both stay legible on graphite. Status text is lifted the same way (red text becomes #FF9090), and the status tints thin out to translucent washes.

### Named Rules
**The Navy-As-Ink Rule.** Navy marks the one action and the one place you are. If a second thing on a screen is navy, one of them is wrong.

**The Status Means Status Rule.** Green, red and amber appear only where something passed, failed or fell back. Never as decoration, never as a brand accent.

**The Muted Floor Rule.** No text is lighter than Muted Ink (#5A6A80), and in dark mode none is dimmer than #9BA4B3. Lighter greys (slate-400 and paler) are for icons and hairlines only.

## Typography

**Display and body font:** Plus Jakarta Sans (400, 500, 600, 700, 800), with the platform sans as fallback.
**Data and label font:** JetBrains Mono (400, 500, 600), with the platform monospace as fallback.

**Character:** a friendly geometric sans for instructions and names, paired with a steady monospace for everything that is printed on a pack or measured. The pairing keeps the interface approachable while making the data feel exact.

### Hierarchy
- **Title** (700, 24px, tight tracking): the page heading, one per page.
- **Headline** (600, 18px): card and dialog headings, such as "Scan Barcode".
- **Body** (400, 14px, 1.5): descriptions, table text, form copy. Prose stays at 65-75 characters.
- **Label** (600, 14px): buttons and field labels.
- **Eyebrow** (JetBrains Mono 600, 11px, 0.14em tracking, uppercase): the stencilled tag above a heading or a field, and every table header.
- **Code** (JetBrains Mono, 12-13px, tabular figures): batch codes, barcodes, dates, prices and counts.

### Named Rules
**The Printed-Is-Mono Rule.** Anything that appears on a pack, or that was read from one, is set in mono with tabular figures. Words are never set in mono.

**The Eleven-Pixel Floor Rule.** No text is smaller than 11px. Use the eyebrow for small labels, not a smaller size.

## Layout

A single centred column per page, 24px between stacked cards. The page width follows the job: 672px for the two-step validator (one task, one column), 896px for the analysis workbench, and 1280px for the data pages (database, history, admin). Spacing follows a 4px grid; cards pad 20-24px.

Navigation is structural, not fluid. Below 768px a fixed bar of up to five tabs sits at the bottom, with the safe-area inset and enough page padding to clear it. From 768px the tabs move into the 56px header. Data follows the same break: product and admin lists are cards on phones and tables from 768px; history is one column, then two from 1024px. Every control is at least 44px tall on phones.

## Elevation & Depth

Hybrid, and quiet. Cards rest on a hairline border and a barely-there shadow; dialogs lift with a softer, wider one. In dark mode depth comes from stepping the surface colour (page, card, raised), and shadows are black only.

### Shadow Vocabulary
- **Card** (`0 1px 2px 0 rgba(12,24,48,0.06), 0 1px 3px 0 rgba(12,24,48,0.05)`): resting cards and tables.
- **Card hover** (`0 6px 20px -4px rgba(12,24,48,0.14), 0 3px 8px -3px rgba(12,24,48,0.08)`): history cards on hover.
- **Dialog** (`0 4px 16px -2px rgba(12,24,48,0.10), 0 2px 6px -2px rgba(12,24,48,0.06)` plus a 1px ring at 5% navy-black): every modal. The backdrop is slate at 50% with a small blur.
- **Dark button** (`0 1px 2px rgba(0,0,0,0.5), 0 2px 6px -1px rgba(0,0,0,0.35)`): primary buttons on graphite. Neutral, never tinted.

### Named Rules
**The No-Glow Rule.** Shadows have an offset and are neutral. A coloured halo, in either theme, is wrong.

## Shapes

Gently rounded and consistent. Controls (buttons, inputs, selects) use an 8px radius; cards and tables 12px; dialogs 16px; chips and code tags 4px; badges, avatars and the step indicator are fully round. The stamp is the one exception: a 10px radius with a double rule, set at -3 degrees like an inked seal. Borders are 1px hairlines. Failed records are marked with a full red-tinted border, never a one-sided bar.

## Components

### Buttons
- **Shape:** 8px radius, 44px tall (12px vertical padding, 14px semibold text).
- **Primary:** ITC Navy fill, white text, small shadow, and the `press` utility (scales to 98% on tap, switched off under reduced motion). Hover moves to Pressed Navy. In dark it becomes the brighter blue with the neutral shadow.
- **Secondary:** white fill, hairline border, Soft Ink text. Used for "Use Camera", "Start Over" and "Cancel". Aim for one primary button per view.
- **Destructive:** a soft red tint with red text for the trigger ("Clear All"); the confirmation dialog carries the solid red button.
- **Disabled / loading:** 50% opacity; a spinner replaces the icon and inherits the button's text colour.

### Inputs / Fields
- **Style:** white fill, hairline border, 8px radius, 14px text, 12px by 14px padding. Labels are eyebrows tied to the field with `for`/`id`.
- **Focus:** a 2px ring in navy (light) or a bright blue (#5B8DEF, dark). Placeholders are Muted Ink and always at least 4.5:1.
- **Error:** an inline red-tinted box with an alert icon, announced as an alert. The app does not use native `alert()` or `confirm()`.

### Navigation
- **Desktop:** 56px translucent header with the logo, tabs, and the user chip. The active tab is navy with a 2px underline.
- **Mobile:** a fixed bottom bar of up to five tabs with 11px labels. The active tab turns navy, gets a mist tint behind its icon and a short navy nub on its top edge.

### Cards / Containers
- **Corner style:** 12px. **Background:** white (graphite surface in dark). **Border:** 1px hairline at 70%. **Shadow:** Card. **Padding:** 20-24px.
- Record cards in History and the audit log show a status badge; a failed record gets a red-tinted border. Thumbnails always show the whole photo so the printed code can be read.

### Chips and badges
- **Status badge:** mono, 11px, uppercase, wide tracking, a dot, and pass or fail tints. **Code tag:** mono on a pale slate fill with a 4px radius, never wrapped.

- **Engine label:** the normal state ("Cloud OCR", "Gemini OCR") is plain muted text with a small brand-blue dot, with no fill and no border, because a healthy status should not compete with the task. Only the fallback ("Local OCR") becomes an amber chip. Both states share one box height so nothing shifts when the engine changes. Blue chips (role, AUTO) use a 35% blue border in dark, never the pale light-theme border.

### Dialogs
- One shared pattern: confirmation dialogs use `ConfirmDialog`, form dialogs use `Modal` or the same overlay and elevation. Every dialog closes on Escape and on a backdrop click (the 2-second "Product Identified" notice dismisses itself). The result dialog and the not-found notice focus their primary button on open; confirmations and forms do not, so a destructive action is never one keypress away.

### The Verdict Stamp (signature)
A double-ruled rounded seal (a 2.5px outer rule and a 1.5px inner rule) in bold mono, uppercase, 0.18em tracking, set at -3 degrees: green PASSED or red FAILED. On open it lands with a 0.26s scale-down press. It is the only decorative motion in the product, and it respects reduced-motion. Beside it, the code comparison sets the master format and the scanned code on aligned rows, with each mismatched character filled red.

## Do's and Don'ts

### Do:
- **Do** use the eyebrow for every field label, section label and table header, in Muted Ink or Pressed Navy.
- **Do** set codes, dates, barcodes and counts in mono with tabular figures.
- **Do** keep touch targets at 44px or more on phones (icon buttons are `h-11 w-11` on phones and may shrink on desktop) and text at 11px or more.
- **Do** reuse `ConfirmDialog` and `Modal` for dialogs, and surface errors inline.
- **Do** check every new view in both themes at 360, 390, 768 and 1280px, and keep it to AA contrast.
- **Do** keep the History report printing black on white whatever the theme.

### Don't:
- **Don't** add a coloured glow, gradient text, or a one-sided coloured border on a rounded box.
- **Don't** use slate-400 or paler for text, or a second brand colour.
- **Don't** put `dark:` variants in components: dark mode is a remap in `index.html`, so use the light utility and let it map.
- **Don't** change the navy ramp, the two fonts, or the logo file.
- **Don't** add motion beyond a 150-300ms fade or slide, and never animate anything but the stamp for effect.
- **Don't** use a native `alert()`, `confirm()` or `prompt()`.
