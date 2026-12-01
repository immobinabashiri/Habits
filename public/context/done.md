# Implemented functionality

What exists in the code, confirmed by reading it (first on 2026-11-03, re-checked in full on 2026-11-30). Behaviour details are in `features.md`. The project is now a git repository, but its 14 commits are coarse (most work landed in the final commit, "all", on 2026-11-08), so this list is grouped by feature rather than dated precisely.

The test scripts in the repository have not been run in either audit. Main UI flows were exercised on a throwaway database in earlier sessions (`ui.md`, `chat.md`), not in this repository's current state.

## Product

- [x] Landing page
- [x] Sign-up and login with email and password
- [x] Google sign-in on the server (no UI entry point, D12)
- [x] Dashboard shell: collapsible sidebar and mobile drawer
- [x] Habit create, edit, archive, restore, delete
- [x] Weekday schedules, core and bonus kinds, timed habits
- [x] Exempt days
- [x] Daily completion and same-day undo
- [x] Day Start Time (custom day boundary): per-user setting, used for completions, progress, streaks, stats, calendar and Telegram contents
- [x] Custom habit order on the Dashboard (drag, touch and keyboard), also used by Calendar and Telegram
- [x] XP and levels, with level-up banner
- [x] Gem wallet and ledger
- [x] Streaks, longest streak, 6-week calendars
- [x] Streak Freezes: buy, use, or let it break
- [x] Configurable streak bonuses
- [x] 10 achievements and the medal list
- [x] Reward shop: CRUD, favorites, purchase, history
- [x] Stats: 7, 30 and 90 day charts, weekday pattern, per-habit table
- [x] Calendar and planning: month, week, day and agenda views; events, workouts, tasks, reminders, notes, goals; repeats; one-day changes to a series; check-off; overdue; conflicts; filters and search; drag-and-drop; weekly priorities, week review, week templates; in-page reminder alerts
- [x] Telegram: account linking, bot commands, notification preferences, scheduled reminders (morning, evening, summary, calendar). Code complete; live setup is a manual step (`docs/TELEGRAM_SETUP_TODO.md`)
- [x] Settings: profile, time zone, Telegram, streak bonuses, appearance, password
- [x] Glassmorphism redesign with five themes (light, dark, minimal, organic, kawaii) plus System; reduce motion
- [x] Dayfacet branding: logo, favicons, PWA manifest and icons, Open Graph image, bot avatar
- [x] Dashboard loading skeleton; themed 404 and error pages
- [x] Slider and switch controls; 24 habit icons and 25 reward icons

## Engineering

- [x] Layered domain, service, API and UI structure
- [x] Shared Zod validation and unified error contract
- [x] Race protection through unique indexes and conditional updates
- [x] Exactly-once notification delivery (log claimed before sending); idempotent webhook handling
- [x] Accessibility conventions (see `ui.md`)
- [x] Test scripts for domain and service logic (no runner, D3 and D17)
- [x] `tests/day-cycle.test.ts` for the Day Start Time rules, runnable with `jiti` (`stack.md`)
- [ ] Calendar and Telegram test scripts: reported as written on 2026-11-06, **missing from the repository** (D25)
- [ ] `.env.example` and the `.gitignore` env rule: reported as added on 2026-11-06, **missing** (D2, D25)

## Schema exists, feature does not

- [ ] Savings goals (`User.goals`)
- [ ] Time log per day (`TimeLog`)
- [ ] Manual ledger adjustments (`adjustment` type)
- [ ] Account-level theme (`settings.theme`, `settings.reduceMotion`; themes are per device)
- [ ] Monthly habit schedules (mentioned in comments only)

## Documentation log

- 2026-11-03: Filled all context files from a full source audit. See `chat.md`.
- 2026-11-03: Full visual redesign and multi-theme system. See `ui.md`.
- 2026-11-03: Refinement pass: sliders, switches, expanded icons, remaining legacy components.
- 2026-11-05: Frontend quality and polish pass.
- 2026-11-06: Habit reordering, Calendar, Dayfacet branding, Telegram notifications.
- 2026-11-30: Full re-audit and synchronisation of every context file against the repository. Corrected D2, added D24 to D29. See `chat.md`.
- 2026-12-02: Audit brief run again. No project changes since 2026-11-30; findings re-confirmed.
- 2026-12-02: Telegram flow check; message length fix.
- 2026-12-02: Day Start Time (custom day boundary) implemented. See `features.md` and `chat.md`.
