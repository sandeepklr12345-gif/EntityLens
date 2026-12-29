# EntityLens

**Five companies share the name Manthan Logistics Private Limited. Two are active in Telangana.** A search page that merges those results by name would hide a legal entity.

EntityLens is a company search project for a [snapshot of 600 fictional Indian businesses](data/README.md). The React interface searches current names, former names and CIN fragments. All queries run in the browser against the bundled CSV.

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To preview a production build, run `npm run build` followed by `npm run preview`.

## Try a search

1. Enter **Manthan Logistics Private Limited**. Five companies share the name.
2. Select **Telangana** and **Active**. Compare the two company numbers and incorporation dates below.
3. Switch to **Kerala**. Restore the five matching companies by clearing the filters.
4. Press Escape in the search box to browse the full directory again.

[The page](src/ui/App.tsx) loads the bundled CSV through [the validator](src/data/companies.ts). [The directory](src/search/directory.ts) checks the input, retrieves candidates, applies both filters and returns [a typed response](src/search/contracts.ts). The page shows ten records at a time. It distinguishes invalid input, a genuine miss and results hidden by filters.

The current engine uses substring matching in CSV order. Pass a different engine to `createDirectory(rows, engine)` to change ranking independently of React.

## Run the checks

[GitHub Actions](https://github.com/sandeepklr12345-gif/EntityLens/actions/workflows/checks.yml) runs the checks and audits production dependencies for high and critical advisories on pushes to main and pull requests.

```sh
npm run check
npm run benchmark
```

| Command | What it checks |
| --- | --- |
| `npm test` | Snapshot integrity, parsing, identity, search coverage and index equivalence |
| `npm run audit:data` | Status counts, names shared across records and current/former name conflicts |
| `npm run evaluate` | Twenty hand-labelled examples with the reference search |
| `npm run benchmark` | Local timings for equivalent exact queries by scan and index |

## How to tell companies apart

| Registered name | State and status | Incorporated | Company number |
| --- | --- | --- | --- |
| Manthan Logistics Private Limited | Telangana · Active | 23 Oct 1997 | U16488TG1997PTC100685 |
| Manthan Logistics Private Limited | Telangana · Active | 5 Dec 2000 | U98736TG2000PTC157129 |

Keep the company number as the identity. Each index maps a key to a list of records. Current and former names have separate indexes so a later ranking step can explain each match.

| Fields compared | Shared groups | Companies in those groups |
| --- | ---: | ---: |
| Registered name | 132 | 308 |
| Name and state | 28 | 57 |
| Name, state and status | 8 | 16 |
| Name, state, status and incorporation date | 0 | 0 |

The date breaks every remaining tie in this snapshot. It does not guarantee identity in future data. Of 90 historical name entries, 86 are distinct and 29 also appear as current names.

## What the baseline measures

[The baseline](src/search/baseline.ts) scans company numbers and both name fields in source order, ignoring case and repeated spaces. It applies state and status together. Empty, punctuation-only and over-128-character queries return no candidates. The directory treats a blank query as browsing.

[The scenario set](evaluation/cases.ts) scores **14/20** with this baseline. Exact sets ignore ordering and require all expected identifiers. Ranking cases check the first result or the top five. Repeated identifiers always fail. The six gaps are current-name priority, abbreviations, missing letters, adjacent transpositions, omitted parentheses and a typo in a former name.

For example, searching for **Harbourly Electricals Private Limited** finds two records. The original file lists the former-name match first. The target ranking puts the current name first and keeps the former match visible.

The test suite guards the working cases. The evaluation reports outstanding gaps separately. To compare another implementation, pass its search function to [evaluate](evaluation/score.ts) with the same rows and cases. The 20 examples are regression cases, not an estimate of production accuracy.

## Scope and limits

- [The importer](src/data/companies.ts) validates the supplied seven-column, unquoted file. A quoted field triggers an explicit error. Use a general CSV parser before accepting other file formats.
- [The exact lookup benchmark](scripts/benchmark.ts) uses three warm-up batches and reports the median of nine measured batches per field. Each batch queries every distinct nonempty value once. Build time is separate. This measures local equality lookups only.
- The scan remains independent of [the indexes](src/data/exactIndex.ts) for comparison. Full ranking and spelling suggestions are future work.
