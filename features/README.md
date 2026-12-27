# Features

What a user can reach, and the recipe that proves each one. Drive them with the `verify-ontario-curriculum` skill.

| ID | Route | Recipe |
|---|---|---|
| `home-shell` | `/` | Elementary is one row per grade (Kindergarten, 1–8) linking each subject's course directly. Secondary is one row per subject listing its digital course codes plus a `+N PDF only` link. |
| `search` | any page | Press `/` (or ⌘K) → type `gr4 fractions` → Grade 4 Math B1.x results. `↑↓` moves, `Enter` opens `/elementary-mathematics/g4-math#B1.x`, `Shift+Enter` adds to the selection. Type `mcv4u` → a link to the official page, because that course is PDF only. |
| `permalink` | `/elementary-mathematics/g4-math#B1.2` | Cold load scrolls to B1.2 and highlights it (amber). From search, the target row is highlighted via `data-hit`. |
| `keys` | any course page | `j`/`k` move focus between expectations (starting from the `#hash` row), `x` toggles selection, `c` copies the link. |
| `picker` | any course page | Tick checkboxes on two different courses → the bottom tray shows the combined count. `Review` opens the sheet with Copy / CSV / Share link / Print / Clear. |
| `share` | `/?sel=<encoded ids>` | Opening a share link adds those expectations to the selection and strips `?sel` from the URL. |
| `compare` | `/elementary-mathematics/compare?g=g3-math,g4-math,g5-math` | Three columns, strands aligned by letter, sticky column headers at 56 px. Below 768 px the courses stack strand by strand. Chips toggle grades (max 4) and update `?g=`. |
| `subject` | `/secondary-mathematics` | Courses grouped by grade, digital first. Digital courses link in-app; PDF-only courses link to the official page. |
| `grades` | `/elementary-mathematics/g4-math` | The switcher under the title links the same program in every grade (secondary: every course code in the subject), current one marked `aria-current`. |

Known gaps: the clipboard contents of Copy are covered by `src/lib/export.test.ts`, not read back in the browser (it needs a permission prompt). Unknown slugs return HTTP 404 (`dynamicParams = false`; every valid page is prerendered). Titles, descriptions, canonicals and the sitemap come from `src/lib/seo.ts`.

## Data

`pnpm snapshot` re-pulls the public DCP content API (cached raw pages in `.cache/dcp/`, `--refresh` to re-fetch) and rewrites `src/data/index.json`, `public/data/courses/**`, `public/data/search.json`.
