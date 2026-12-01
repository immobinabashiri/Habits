# Project overview

Start here. First audited against the source on 2026-11-03; fully re-audited and synchronised on 2026-11-30 (see `chat.md`).

> **WARNING: this folder is inside `public/`.** Next.js serves everything in `public/`, so once deployed these files are readable by anyone at `/context/<file>.md`. No middleware or rewrite blocks that path. They contain no secrets, but they do describe known weaknesses (see `architecture.md`). Move the folder out of `public/` before deploying. See D1.

> **CRITICAL (2026-11-30): real secrets are committed to git and pushed.** `.env` is tracked (since commit `a362f59`) and present on `origin/main`; all 8 variables in it hold values, including the database URI, `NEXTAUTH_SECRET`, the Telegram bot token, the webhook secret and `CRON_SECRET`. The `.gitignore` fix described in older entries is **not** in this repository. See D2.

## Evidence labels used in all context files

- **Verified** (the default for anything unlabelled): confirmed directly in source or config.
- **Inferred**: strongly suggested by the implementation, not explicitly confirmed.
- **Unknown**: cannot be established from this codebase.

## What the application is

**Dayfacet**, formerly the working title Gem Habits (`package.json` name: `habittracker`; see `docs/BRANDING.md`), is a multi-user, gamified habit tracker. Users define habits on weekly schedules, complete them daily to earn XP and gems, build streaks, unlock achievements, and spend gems in a personal reward shop they define themselves. Tagline: "Build habits. Earn gems. Treat yourself." (`src/app/layout.tsx`).

Economy values are largely self-set (habit XP and gems, milestone bonuses, reward prices), within caps. **Inferred:** this is a self-motivation tool, not a competitive economy, so "cheating" only affects the user's own account.

**Inferred:** the app is a port of an earlier single-file HTML app. Many comments map fields to it (`HTML: S.comp`, `HTML: dur, unit, xb`). That app is not in this repository.

## Glossary

| Term | Meaning |
|---|---|
| Core habit | Earns XP only. Gems are forced to 0 |
| Bonus habit | Earns XP and gems |
| Timed habit | Completed by logging minutes; extra blocks earn a bonus |
| DateKey | `YYYY-MM-DD` string for a day in the user's time zone. Never a `Date` |
| Tracking day | The user's habit day. It starts at their **Day Start Time** (default 00:00) and is named after the date it starts on: with 04:00, Tuesday 01:00 is still Monday. Completions, progress, streaks and stats use it (`lib/domain/day-cycle.ts`) |
| Day Start Time | Per-user setting (`settings.dayStart`, 00:00 to 11:59) that sets when the tracking day starts |
| Exempt day / skip day | A date that does not count for a habit. UI uses both "Exempt days" and "Skip day" |
| Streak | Consecutive scheduled days completed. Computed, never stored |
| Streak Freeze | Item bought with gems that rescues a recently missed day |
| Milestone / streak bonus / medal | Gems paid when a streak reaches a set length. Code says milestone, UI says streak bonus, the achievements data says medal |
| Wallet | Cached balances on the user: gems, XP, totals, freezes |
| Ledger | Append-only `Transaction` collection recording gem changes |

## Directory map

```
src/app/              Routes: public pages, /dashboard/*, /api/* route handlers (30),
                      plus metadata files (manifest.ts, icon.svg, apple-icon.png, favicon.ico)
src/components/<area>/ UI per feature: dashboard, calendar, habits, rewards, streaks,
                      stats, achievements, settings, auth, layout, ui
src/lib/domain/       Pure business rules, no I/O. Safe on client and server.
                      day-cycle.ts = the ONLY place that decides the user's tracking day
src/lib/services/     Business operations using the database. Server only
src/lib/db/           Mongoose models and schema helpers. Server only
src/lib/validation/   Zod schemas shared by client and server
src/lib/api/          http.ts = server route helpers; *-client.ts = browser fetch wrappers
src/lib/auth/         NextAuth options, session helper, auth rules and messages
src/lib/config/       server-env.ts: Telegram and CRON_SECRET config, secret comparison. Server only
src/lib/telegram/     api.ts = Bot API client (server only); messages.ts = every bot text (pure)
src/lib/errors.ts     Error catalogue shared by client and server
src/lib/brand.ts      Product name, copy and colours (BRAND), siteUrl()
src/lib/theme.ts      Theme registry and reduce-motion state (localStorage)
src/lib/sidebar.ts    Sidebar cookie name
src/styles/           Theme tokens, shared visual primitives, backdrop
src/types/            Shared TypeScript types (records, public DTOs, page data)
src/utils/            connectDB (server only), bcrypt helpers
tests/                Two hand-rolled test scripts (domain, service). See stack.md
docs/                 Operator docs: BRANDING.md, CRON_JOBS.md, TELEGRAM_SETUP_TODO.md
public/brand/         Logo, PWA icons, Open Graph image, Telegram bot avatar
public/               Also default Next.js SVGs (empty, unreferenced) and this context folder
```

The folders match the real dependencies, checked by tracing imports. One caveat: `src/lib/api/` mixes server (`http.ts`) and browser (`*-client.ts`, `client.ts`) code.

The repository also contains 183 committed macOS metadata files (`._*`, "AppleDouble") alongside real files, plus empty `install/` and `zod/` folders at the root. None are used; see D24.

## Where to read next

| File | Contents |
|---|---|
| `stack.md` | Versions, configuration, env vars, scripts, tests, workflow |
| `architecture.md` | Layers, data flow, data model, API, auth, risky areas, technical debt register (D-numbers) |
| `features.md` | What each feature does and its exact business rules |
| `ui.md` | Design system, five themes, how to add a theme |
| `rules.md` | Coding conventions and how to add features |
| `done.md` | Implemented functionality checklist |
| `current-task.md` | Current work state |
| `chat.md` | Session hand-off log |
| `prompt.md` | The most recent task brief. It is overwritten per task. Since 2026-11-30 it holds the documentation-audit brief (review the project, synchronise this folder, no code changes); earlier briefs are summarised in `chat.md` |
| `docs/BRANDING.md` | Why the name Dayfacet, brand assets |
| `docs/TELEGRAM_SETUP_TODO.md` | Manual steps to switch Telegram on |
| `docs/CRON_JOBS.md` | The scheduled notification job |

## Project history

Since this audit the folder is a git repository (branch `main`, remote `origin` on GitHub, in sync at commit `6852621`). The log has 14 commits from 2026-10-17 to 2026-11-08 with short messages ("add models", "APIs", "complete", "all"). Most of the work described in `chat.md`, including this context folder, arrived in the last commit, so the log gives dates only roughly. There is no changelog.

## Unknown

- Whether the app is deployed, and where. No deployment config exists. `.env` has an `https` non-local `NEXT_PUBLIC_SITE_URL`, which suggests a planned or real public address (**Inferred**).
- Whether the GitHub repository is public or private. This matters for D2.
- Roadmap, beyond code comments mentioning a future monthly schedule kind.
- Usage, scale and backup arrangements of the database.
