# Curriculum Explorer (Ontario, unofficial)

A fast, static explorer for the Ontario K–12 curriculum, built for teachers: instant search across ~14.5k expectations, permalinks to every expectation, side-by-side grade comparison, and a picker that copies selected expectations into a lesson plan (rich table, CSV, share link, print).

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm test           # normalizer, search and export self-checks
pnpm snapshot       # refresh curriculum data from the public DCP content API
pnpm build          # prerenders every subject, course and compare page
```

Data comes from the public content API behind dcp.edu.gov.on.ca (`scripts/snapshot.mts` → `scripts/normalize.mts`). Curriculum content © King's Printer for Ontario. This project is not affiliated with the Government of Ontario.

See `features/README.md` for what's built and how to verify it.
