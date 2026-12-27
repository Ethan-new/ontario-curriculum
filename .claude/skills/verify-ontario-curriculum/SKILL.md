---
name: verify-ontario-curriculum
description: Launch and drive the ontario-curriculum Next.js web app (App Router, Next 16.5, pnpm) in a real browser to prove a UI change works, and capture screenshot and ARIA-snapshot evidence. Use after changing anything under src/app, src/components, or next.config.ts, or when asked to verify, screenshot, or demo the site.
---

# Verify ontario-curriculum

The app is a browser web app. Its routes live in `src/app/` and its components in `src/components/`. The helper is `.claude/skills/verify-ontario-curriculum/scripts/verify.sh`, and every command below runs from the repo root. Read `features/README.md` before you drive anything. It lists what a user can reach and which recipe proves each feature.

## Launch

```bash
.claude/skills/verify-ontario-curriculum/scripts/verify.sh launch
```

- The helper runs `pnpm exec next dev --port 3100` (set `VERIFY_PORT` to change the port). It waits until `.next/dev/lock` names a live pid and `GET /` answers, then prints `STARTED <url> pid <n>`. A cold start takes under a second, and the first request compiles the route.
- **Only one dev server can run per checkout.** A second `next dev` exits with "Another next dev server is already running". When a server is already up, usually the user's own `pnpm dev`, the helper prints `REUSED <url>` and drives that one. Treat a reused instance as read-only and never stop it. When a later feature writes data, check the feature file for whether driving a reused server is allowed.
- There is no database, seed data, auth, or env var yet. Add any of them to this section when the app gains them.
- If `pnpm install` has never run, run it first.

## Doctor

Run this first, and again whenever something looks off:

```bash
.claude/skills/verify-ontario-curriculum/scripts/verify.sh doctor
```

It prints `url= http= <title> pid= owner= commit=`. A healthy instance returns `http=200`, a `<title>` (currently `Ontario Curriculum Expectations, K–12 – Curriculum Explorer`, from `homeMeta` in `src/lib/seo.ts`), and the commit you expect. It exits 1 with `UNHEALTHY` otherwise. If the page shows an error overlay, read `.verify/dev.log` when you started the server, or `.next/dev/logs/next-development.log` when you reused one.

## Drive

Use the Playwright MCP tools (`mcp__plugin_playwright_playwright__*`). Load them with ToolSearch first.

1. `browser_navigate` to `<url><route>`, using the url from `doctor`.
2. `browser_snapshot` gives the ARIA tree. Act on elements by role and accessible name with `browser_click`, `browser_type` and `browser_fill_form`, using the `ref` from the snapshot. Never use coordinates.
3. Check `browser_console_messages` at level `error` after each step. The `[HMR] connected` and React DevTools lines are normal dev noise.
4. Call `browser_close` when you are done.

The dev server adds a `button "Open Next.js Dev Tools"` and a badge hint to every snapshot, and Next adds an empty `alert` node, its route announcer. They are framework chrome, not part of the app, so leave them out of any assertion.

If the MCP tools are not available, `verify.sh shot <route> [name]` takes a headless full-page screenshot through the installed Google Chrome (`npx playwright@1.66.1 screenshot --channel chrome`), with no browser download needed. A screenshot alone cannot prove an interaction.

## Evidence

- Put proof under `.verify/evidence/` (the helper makes that folder ignore itself in git). Name each file `<feature-id>-<step>`, for example `browser_snapshot` with `filename: ".verify/evidence/home-shell.aria.yml"` and `browser_take_screenshot` with `filename: ".verify/evidence/home-shell.png"`.
- Prove the real user path: navigate and click as a user would. Never use test-only endpoints, never set state by hand, and never call internals.
- Capture both the action and the resulting state, for example the snapshot before a click and the snapshot after it, not only the final screen.
- When a feature has side effects, such as data written or requests sent, verify them separately from what the page shows.
- Report the feature ID, the route, and the commit with every artifact. Report any entry point you could not reach as unverified, along with the reason. Never count it as covered through a different path.

## Cleanup

```bash
.claude/skills/verify-ontario-curriculum/scripts/verify.sh stop
```

This kills only the server that `launch` started, using the pid recorded in `.verify/started.pid`. A reused server is left running. Evidence stays in `.verify/evidence/`. Also run `browser_close`. The Playwright MCP writes its own scratch files to `.playwright-mcp/`, which ignores itself in git. Never kill processes by name.

## Helpers

`scripts/verify.sh launch | doctor | shot <route> [name] | stop`. Each subcommand is described in its section above.
