# Small Group PWA

Church small-group app: weekly meal sign-ups, anonymous-draw prayer requests, private meeting notes. Multi-group.

- **Spec:** docs/superpowers/specs/2026-07-02-small-group-pwa-design.md
- **Plans:** docs/superpowers/plans/ (execute in order)

## Commands (all via mise)

- `mise run dev` — dev server
- `mise run db:up` — local Postgres (Docker, required before tests)
- `mise run test` — Vitest unit + integration
- `mise run e2e` — Playwright smoke
- `mise run lint` / `knip` (unused code) / `typecheck` / `build`

## Conventions

- Trunk-based: feature branch → PR → main (main = production on Vercel).
- All DB access through `src/db/client.ts` (Drizzle). Schema in `src/db/schema.ts`.
- Mobile-first UI: Tailwind + shadcn/ui.
- Visual design: "Hearth" theme — Tailwind-ready tokens and screen notes in docs/design/hearth/ (high fidelity; recreate faithfully).
- Screens are built from shared pieces in `src/components/`: `Page`/`PageHeader` (`page.tsx`), `Section`, `ListCard` and its rows (`list-card.tsx`), `BottomSheet`/`ConfirmSheet`, `BackRowAction` (`back-bar.tsx`), and `Button` in three looks (`solid`, `quiet`, `danger`) and three sizes (`full`, `small`, `icon`). Extend these rather than styling a screen by hand. In `cn(...)`, put `leading-*` after the text size, or tailwind-merge drops it.
- The theme blocks in src/app/globals.css are a HAND-COPY of docs/design/hearth/theme.css — no automated sync. After editing theme.css, re-paste its `:root` / `[data-theme]` / `@theme inline` blocks into globals.css.
- Production: https://small-group-app-beta.vercel.app (Vercel, personal account; GitHub repo sameer-mall/small-group-app).
- Auth: Better Auth (`src/lib/auth.ts`); group operations live in `src/lib/groups.ts` behind DAL guards (`src/lib/dal.ts`) — server actions stay thin. `requireMember` is for pages and shows the not-found page to anyone outside the group; code that server actions call uses `requireMembership` (`src/lib/membership.ts`), whose `"forbidden"` they turn into an inline message.
- Lint and types: `eslint.config.mjs` holds the strict rules and `lint/app-rules.mts` the app's own (tested in `lint/app-rules.test.ts`). Every rule is an error, and turning one off inline is an error too: fix the code instead.
  - No comments in `.ts`/`.mts`/`.tsx` files. Say it with a name or a type, put the reasoning in the pull request, and record a lasting constraint here. Only compiler and lint directives stay.
  - No `as` casts (except `as const`) and no `!`. Parse or narrow unknown data (`isRecord`, zod), use `itemAt(list, i)` where an item must exist, and `db.execute<Row>(...)` for raw SQL rows.
  - No effects or timers in `src/components/**/*.tsx`: put them in a named `use-*.ts` hook beside the component.
  - Limits: 3 parameters, 8 props, 80 lines a function (150 in `.tsx`), 400 lines a file (800 for tests). E2E specs take named waits from `e2e/helpers.ts`, not timeout numbers.
- `nextCookies()` must stay the last plugin in `src/lib/auth.ts` (a Better Auth requirement).
- Validation: zod (v4) for input from outside the code, on the server. Server actions parse their `FormData` with a zod schema (`schema.safeParse(...)`, returning `formError(form.error)` from `src/lib/form-error.ts` as the inline error, so schema messages are user-facing copy). Server env vars are validated once in `src/lib/env.ts`: read them from `env`, not `process.env` (except `NEXT_PUBLIC_*` in modules the browser imports). Derive types from schemas with `z.infer` instead of restating them. Keep zod out of `"use client"` components and browser-shipped modules (e.g. `src/lib/sentry-config.ts`) so it stays out of the client bundle.
- Studies: a group has at most one current study (`ended_at` null, enforced by a partial unique index); a meeting's `study_id` is null for socials. Rules in `src/lib/studies.ts`, display logic in `src/lib/study-display.ts`. Spec: docs/superpowers/specs/2026-12-26-studies-design.md.
- Push notifications: `src/lib/push.ts` is the transport (subscriptions, `sendToUsers`), `src/lib/notifications.ts` has one `notify*` function per event, taking ids only. Server actions schedule them with `after()` once the save has succeeded; never await a push in the request. Copy and recipients are tested in `src/lib/notifications.test.ts` and `tests/integration/notifications.test.ts`.
- What's new: a user-facing change adds an entry at the TOP of `src/lib/whats-new.ts` in the same PR, with the next id (never reuse or renumber). Write it for members: one or two sentences, no PR numbers or jargon, no em dashes. Members see unseen entries once in a popup, then on Settings → What's new. Skip invisible work (speed-ups, refactors) unless members would feel it. Spec: docs/superpowers/specs/2026-10-07-whats-new-design.md.
- Profile photos: `src/lib/avatars.ts` (sharp normalizes to a 256px WebP and writes `user.image`) over `src/lib/avatar-storage.ts` (Vercel Blob when a store is connected: `BLOB_STORE_ID` plus Vercel's OIDC token, or a `BLOB_READ_WRITE_TOKEN`; inline data URLs locally and in CI; off on Vercel without a store). Render with `<Avatar>`; nothing else writes `user.image` (Better Auth's update-user refuses `image`).
- Cold launch: the service worker answers a page load of the home screen (only: other screens act on what they show) with the copy saved last time, and the page then refreshes in place: `src/lib/launch-copy.ts` (the logic, shared by both sides), `src/app/sw.ts`, `src/components/launch-copy.tsx` over `use-launch-copy.ts`, `e2e/launch.spec.ts`. No `loading.tsx` or `<Suspense>` above a page: on Next 16.2 a save made under one can stay off the screen until the next refresh.
- Revalidation: to refresh every screen use `revalidatePath("/(app)", "layout")`, never the root layout (`revalidatePath("/", "layout")`). Every route carries the root layout's cache tag, including the static service worker (`/serwist/sw.js`), so that call marks it stale and Vercel tries to rebuild it at runtime. The rebuild fails there, and one that succeeded would be worse: it would have no `.next/static` or `public/` to list in the precache manifest. Don't try to make it succeed. Guarded by `src/revalidation.test.ts`.
- Offline: a failed `router.refresh()` reloads the whole page and loses unsaved text, so background refreshes go through `refreshIfOnline` (`src/components/refresh-if-online.ts`). Actions on the meeting page and the prayer wall are wrapped in `orUnreachable` (`src/components/or-unreachable.ts`), which turns a failed request into an inline message instead of the error page.
- Monitoring: Sentry, configured in `src/lib/sentry-config.ts` (plan 6). Nothing sent to Sentry may contain user content (prayer requests, notes, names, emails, sign-in codes): ids and codes only. Server action files call `logRefusal(err)` (`src/lib/monitoring.ts`) first thing in their refusal mapping.
