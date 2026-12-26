# Handoff: Hearth — church small group PWA theme

## Overview
"Hearth" is a mobile PWA for a church small group: weekly meetings with a meal
sign-up (claim ingredient slots from a shared recipe), an anonymous "prayer
bowl" draw, and private per-meeting notes. Bottom tabs: **Meetings, Recipes,
Prayers, Group, Settings** (the original design had four, without Settings). The aesthetic is
warm, simple, and highly legible for a mixed-age group: cream + terracotta,
serif headings, generous tap targets.

## About the Design Files
The `.dc.html` files in this bundle are **design references created in HTML** —
prototypes showing intended look and behavior, not production code. The task is
to **recreate these designs in the target codebase's environment** (React,
Vue, etc.) using its established patterns — or, if the app doesn't exist yet,
pick an appropriate stack and implement them there. `theme.css` is the
extracted design system and IS intended to be used (or translated into your
token system) directly.

## Fidelity
**High-fidelity.** Recreate pixel-perfectly. The December 2026 design polish
(`docs/superpowers/specs/2026-12-26-design-polish-design.md`) replaced the
original colors, buttons, dialogs, and type sizes: where the two differ,
`theme.css` and that spec win.

## Theme
Everything lives in `theme.css` as CSS custom properties:
- **Fonts**: Lora (headings, titles, prayer-quote text) + Public Sans (body).
  Loaded from Google Fonts.
- **Light mode** on `:root`, **dark mode** under `[data-theme='dark']` —
  a warm brown dark theme (never gray/black), with a brighter "ember"
  terracotta (`--accent-strong: #F0B08A`) for links/active states.
- Every text and fill pair reaches 4.5:1 in both themes. Check any new color.
- The "utility cheat sheet" comment names the class for each job.

## Building blocks
Screens are put together from these (`src/components/`), not from one-off classes:
- **Buttons** (`ui/button.tsx`): three looks, `solid` (the main action), `quiet`
  (beige, everything else), `danger` (plainly red: delete and leave). Three
  sizes, `full` (50px), `small` (36px), `icon` (36px circle). Never bare text or
  an outline.
- **Page** (`page.tsx`): 20px sides, 30px Lora title, optional line under it and
  one action beside it.
- **Section** (`section.tsx`): 14px semibold label in sentence case, optional
  action on the right.
- **List card** (`list-card.tsx`): one white card, a hairline between rows.
- **Sheets** (`bottom-sheet.tsx`, `confirm-sheet.tsx`): every dialog comes up
  from the bottom with a 22px Lora title and a round close button. A confirmation
  stacks its action over Cancel, and Cancel has the focus.
- **Back row** (`back-bar.tsx`): round back button on the left, the page's ⋯ menu
  on the right.

## Screens (see `Small Group PWA.dc.html`, ids 3a–3n + 2a)
- **3a** Sign in — emailed 6-digit code + Google button (the HTML reference shows the original magic-link version; the code step reuses its input/button recipes)
- **3b** Joined via invite — waiting for admin approval
- **3c** Create a group
- **3d** Home — upcoming/past meetings; **3e** empty state; **3f** new-meeting bottom sheet
- **3n** Meeting page — meal sign-up (claim/release/add item) + prayer bowl *waiting* state
- **3g** Meeting — no meal yet + prayer bowl *open* (compose with "include my name" toggle)
- **3h** Meeting — prayer bowl *drawn* (the one request you drew; author name only if opted in)
- **3i** Recipes library; **3j** recipe detail; **3k** new recipe form
- **3l** Prayers — drawn history grouped by week
- **3m** Group — admin view: pending join request approve/deny, invite link copy/rotate, promote/remove
- **2a** Dark-mode reference of the meeting page

`Flow Walkthrough.dc.html` shows the four core flows in order with captions
(joining, starting a group, planning the meal, prayer bowl) — use it to
understand navigation and state transitions.

## Key interactions & behavior
- **Meal slots**: unclaimed shows a dashed avatar + terracotta "Claim" pill;
  claimed by me shows a quiet "Release" button; claimed by others shows their name.
  Recipe items are copied into the meeting at selection time (editing a
  recipe never changes past weeks).
- **Prayer bowl states**: open (compose, editable until draw) → gathering
  (submitted ✓ / waiting on / not joined lists; Draw button with confirm) →
  drawn (each participant sees exactly one request, never their own;
  author shown only if they opted in). Requests are never listed publicly.
- **My note**: private, autosaves ("Saved just now"), "Only you can see this".
- **Admin**: approve/deny join requests, copy/rotate invite link,
  make admin / remove via per-member ⋯ menu (destructive action in
  `--danger`).

## Files
- `theme.css` — design tokens, rewritten as Tailwind v4 CSS (`@theme inline`); paste into `src/app/globals.css` per its header comment
- The full HTML mockups (`Small Group PWA.dc.html`, `Flow Walkthrough.dc.html`, `support.js`) are **not vendored** to keep the repo lean — they live in the Claude Design project and the original export zip (`~/Downloads/Church small group PWA.zip`). The screen inventory and interaction notes above are the in-repo summary.
