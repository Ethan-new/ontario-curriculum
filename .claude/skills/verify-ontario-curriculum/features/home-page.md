# Home page

The home page is what a user sees at the site root. Right now it is the bare template: a document titled `Create Next App` and an empty `main` landmark with no visible content.

## Sub-features

- `home-load` makes `/` answer 200 and render without errors in the console or the error overlay.
- `home-title` shows the document title from `metadata` in `src/app/layout.tsx`, currently `Create Next App`.
- `home-shell` renders the page body with a `main` landmark, from `src/app/page.tsx`.

## How to get to it (user POV)

- Open the site url (`<url>/`) in a browser.

## Driving it with Playwright MCP

Preconditions:

- `verify.sh doctor` reports `http=200`.

- **Load.** Open the root. Call `browser_navigate` with `<url>/`. The result reports `Page Title: Create Next App`.
- **Shell.** Read the accessibility tree. Call `browser_snapshot`. The tree contains a `main` node. Apart from the dev-only `Open Next.js Dev Tools` button, the badge hint, and an empty `alert` (the route announcer), the template has nothing else, so `main` has no children.
- **No errors.** Check the console. Call `browser_console_messages` with level `error`. It returns no entries.
- **Proof.** Save the state. Call `browser_snapshot` with `filename: ".verify/evidence/home-shell.aria.yml"` and `browser_take_screenshot` with `filename: ".verify/evidence/home-shell.png"`, `fullPage: true`, `scale: "css"`.

## Gotchas

- When `page.tsx` or `metadata` changes, update the expected title and shell above in the same change. Otherwise this recipe will fail on correct code.
- The empty page screenshots as a blank white image, so for now the snapshot is the real proof.
- The first request after launch compiles the route. If `browser_navigate` times out once, retry before you call it a failure.
