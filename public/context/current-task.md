# Current task

**Status (2026-11-30): no feature work in progress.** A documentation-only re-audit has just finished: every context file was checked against the repository and corrected (`chat.md`). No application code, configuration or dependency was changed. The next task has not been defined.

Update this file when work starts: goal, scope, files involved, decisions, and what remains.

**Latest finished feature work (2026-11-06):** Dayfacet branding and Telegram notifications (manual steps in `docs/TELEGRAM_SETUP_TODO.md`); before that, the Calendar and planning system and habit reordering. Open follow-ups from then: the Habits page still uses creation order; no web push or email; editing a template's lines; "this and following" series edits.

## Needs the owner's decision

Listed by urgency, none of them started. Details are in the debt register in `architecture.md`.

1. **D2 (critical):** `.env` with real secrets is committed and pushed to GitHub. Rotate the database password, `NEXTAUTH_SECRET`, the Telegram bot token, `TELEGRAM_WEBHOOK_SECRET` and `CRON_SECRET`; stop tracking `.env`; restore the ignore rule; decide whether to purge it from history. Also confirm whether the GitHub repository is public.
2. **D25:** the 2026-11-06 session's `.env.example`, `.gitignore` change and two test files are missing. Recover them from wherever that work was done, or recreate them.
3. **D1:** move `public/context/` out of `public/` before any deployment.
4. **D24:** remove the 183 committed `._*` files (and the empty `install/`, `zod/` folders) so `npm run lint` works again.
5. **D3:** add a safety guard to `tests/service.test.ts`, or point it only at a disposable database.
6. **D4, D5:** decide on auth rate limiting and on closing the raw error-code email leak.

## Open product questions

- Is exempting a *past* missed day for free intended, given Streak Freezes cost gems? (D8)
- Should a completed day that is later exempted count toward the streak? Screens currently disagree. (D7)
- Should Google sign-in get a button, or be removed? (D12)
- Should the Habits page follow the custom habit order?
- What is the intended test command? (`stack.md`)
- Is the app deployed anywhere, and is the Telegram bot live? (`.env` points to a public `https` address, which suggests a deployment, but this is not verified.)
