# Home page

The home page is what a user sees at the site root. It has a search button and links to every digital course, by grade under **Elementary** and by subject under **Secondary**.

## Sub-features

- `home-load` makes `/` answer 200 and render without errors in the console or the error overlay.
- `home-title` shows the document title from `homeMeta` in `src/lib/seo.ts`, currently `Ontario Curriculum Expectations, K–12 – Curriculum Explorer`.
- `home-shell` renders the heading, the search button, and the **Elementary** and **Secondary** sections, from `src/app/page.tsx`.

## How to get to it (user POV)

- Open the site url (`<url>/`) in a browser.

## Driving it with Playwright MCP

Preconditions:

- `verify.sh doctor` reports `http=200`.

- **Load.** Open the root. Call `browser_navigate` with `<url>/`. The result reports `Page Title: Ontario Curriculum Expectations, K–12 – Curriculum Explorer`.
- **Shell.** Read the accessibility tree. Call `browser_snapshot`. The `main` node contains the level 1 heading `Ontario curriculum expectations`, a search button, and two regions named `Elementary` and `Secondary`. Each region contains course links. Ignore the dev-only `Open Next.js Dev Tools` button and the empty `alert` (the route announcer).
- **No errors.** Check the console. Call `browser_console_messages` with level `error`. It returns no entries.
- **Proof.** Save the state. Call `browser_snapshot` with `filename: ".verify/evidence/home-shell.aria.yml"` and `browser_take_screenshot` with `filename: ".verify/evidence/home-shell.png"`, `fullPage: true`, `scale: "css"`.

## Gotchas

- When `page.tsx` or `homeMeta` changes, update the expected title and shell above in the same change. Otherwise this recipe will fail on correct code.
- The number of expectations in the intro text changes with each `pnpm snapshot`. Do not check for an exact number.
- The first request after launch compiles the route. If `browser_navigate` times out once, retry before you call it a failure.
