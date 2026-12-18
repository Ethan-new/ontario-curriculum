# ontario-curriculum verification map

This directory is the maintained source for verifying the user-facing behavior of the ontario-curriculum site. Read this index before you drive the app, then follow the matching feature file as the recipe.

## Baseline preconditions

- `verify.sh launch` printed `STARTED` or `REUSED` with a url.
- `verify.sh doctor` reports `http=200`, a title, and the expected commit.
- The app has no data, auth, or env vars yet, so there is no other baseline state.

## Driving conventions

- Start every recipe from a fresh `browser_navigate`.
- Use ARIA roles and accessible names from `browser_snapshot`, never CSS selectors or DOM position.
- Leave the dev-only `Open Next.js Dev Tools` button and the badge hint out of assertions.
- A reused dev server belongs to the user, so drive it read-only.

## Proof and skip reporting

- Save an ARIA snapshot and a screenshot to `.verify/evidence/<feature-id>-<step>.*`.
- Record the feature ID, the route, and the commit with every artifact.
- Report an unreachable entry point with what you tried and the precondition that was not met. Never report it as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then has exactly four H2 sections, in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with Playwright MCP`, and `Gotchas`. Keep implementation details out, apart from the source files that a recipe's expected values come from.

## Features

- [Home page](./home-page.md) covers the root route `/`, the document title, and the page shell. This is the only route that exists so far. Add a file here for each new route or user flow.
