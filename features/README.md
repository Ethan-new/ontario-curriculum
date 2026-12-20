# Features

What a user can reach, and the recipe that proves each one. Drive them with the `verify-ontario-curriculum` skill.

| ID | Route | Recipe |
|---|---|---|
| `home-shell` | `/` | Subjects grouped Elementary / Secondary, each card shows a grade span or course count and PDF-only count. |
| `search` | any page | Press `/` (or ⌘K) → type `gr4 fractions` → Grade 4 Math B1.x results. `↑↓` moves, `Enter` opens `/elementary-mathematics/g4-math#B1.x`, `Shift+Enter` adds to the selection. |
| `permalink` | `/elementary-mathematics/g4-math#B1.2` | Cold load scrolls to B1.2 and highlights it (amber). From search, the target row is highlighted via `data-hit`. |
| `keys` | any course page | `j`/`k` move focus between expectations (starting from the `#hash` row), `x` toggles selection, `c` copies the link. |
| `picker` | any course page | Tick checkboxes on two different courses → the bottom tray shows the combined count. `Review` opens the sheet with Copy / CSV / Share link / Print / Clear. |
| `share` | `/?sel=<encoded ids>` | Opening a share link adds those expectations to the selection and strips `?sel` from the URL. |
| `compare` | `/elementary-mathematics/compare?g=g3-math,g4-math,g5-math` | Three columns, strands aligned by letter, sticky column headers at 56 px. Chips toggle grades (max 4) and update `?g=`. |
| `subject` | `/secondary-mathematics` | Digital courses link in-app; PDF-only courses link to the official page. |

Known gaps: the clipboard contents of Copy are covered by `src/lib/export.test.ts`, not read back in the browser (it needs a permission prompt). Unknown slugs render the not-found page with `noindex` but HTTP 200 (soft 404, because the page body streams inside Suspense).

## Data

`pnpm snapshot` re-pulls the public DCP content API (cached raw pages in `.cache/dcp/`, `--refresh` to re-fetch) and rewrites `src/data/index.json`, `public/data/courses/**`, `public/data/search.json`.
