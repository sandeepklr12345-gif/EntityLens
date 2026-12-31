# EntityLens

**[Search the directory](https://sandeepklr12345-gif.github.io/EntityLens/)** · [Compare two namesakes](https://sandeepklr12345-gif.github.io/EntityLens/?q=Manthan+Logistcs+Pvt+Ltd&state=Telangana&status=Active&compare=U16488TG1997PTC100685%2CU98736TG2000PTC157129&view=compare&diff=1) · [Architecture](docs/architecture.md) · [Latest checks](https://github.com/sandeepklr12345-gif/EntityLens/actions/workflows/checks.yml)

**Five companies share the name Manthan Logistics Private Limited. Two are active in Telangana.** A search page that merges those results by name would hide a legal entity.

EntityLens searches [600 fictional Indian companies](data/README.md) by current name, former name or company identification number (CIN). React and TypeScript run the search in the browser. Vite bundles the CSV, local fonts and application code into a static site.

<img src="https://raw.githubusercontent.com/sandeepklr12345-gif/sandeepklr12345-gif/58e17ee3f0b63732ab9feb02069dbad16c84ff58/metro/routes/desk.svg" width="100%" alt="" />

| Try it live | What to look for |
| --- | --- |
| [Misspelled company name](https://sandeepklr12345-gif.github.io/EntityLens/?q=Manthan+Logistcs+Pvt+Ltd) | Five namesakes survive a missing letter and abbreviated suffixes. |
| [Former name](https://sandeepklr12345-gif.github.io/EntityLens/?q=Harbourly+Electricals+Private+Limited) | A current and a former name match the same query. The label explains which is which. |
| [Mistyped CIN](https://sandeepklr12345-gif.github.io/EntityLens/?q=U26441RJ1988PLC100138) | Confirm a suggestion before opening a different company number. |
| [Conflicting filters](https://sandeepklr12345-gif.github.io/EntityLens/?q=Manthan+Logistics+Private+Limited&state=Maharashtra&status=Active) | Removing the state restores four matches. Removing the status restores one. |

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To preview a production build, run `npm run build` followed by `npm run preview`.

## Try a search

1. Enter **Manthan Logistics Private Limited**. Five companies share the name.
2. Select **Telangana** and **Active**. Select both records and choose **Compare**.
3. Turn on **Differences only**. The two companies have different CINs, incorporation dates, paid-up capital and former names. Their state and status match.
4. Choose **Copy link** and open the address in another tab. The same two companies and four differences should appear.
5. Close the comparison and switch to **Kerala**. Restore the five matching companies by clearing the filters.
6. Press Escape in the search box to browse the full directory again.

[The page](src/ui/App.tsx) loads the bundled CSV through [the validator](src/data/companies.ts). [The directory](src/search/directory.ts) checks the input, retrieves candidates, applies both filters and returns [a typed response](src/search/contracts.ts). The page shows ten records at a time. Use the page selector below the results to jump to another page. Remove individual filters beside the result count to keep your query and the other filter. It distinguishes invalid input, a genuine miss and results hidden by filters.

## Compare and share

Select up to two companies, even across different searches or pages. [The comparison](src/ui/comparison.ts) uses the underlying field values before formatting dates and rupee amounts. Each selection uses the full CIN. The selection bar and comparison headings show the last six digits to help distinguish namesakes. The dialog counts differences across six fields. Use **Differences only** to hide shared values.

**Copy link** captures the current query, filters, page and selected companies. Copy from the open dialog to include the comparison and its difference setting. If clipboard access fails, the app shows the address for manual copying. A localhost link requires a server running at the same address on the device opening it.

[Link validation](src/ui/location.ts) drops unknown filters and invalid or duplicate CINs. An out-of-range page opens the last available page. Filter and page changes create browser history entries. Typing updates the current entry so Back skips individual keystrokes.

**Keyboard controls** — Alt+K focuses the search field and selects its text. Tab moves between controls. Space toggles a focused checkbox. Escape closes an open dialog or clears a focused search box.

## How matching works

- **Literal names first.** [The retriever](src/search/retrieve.ts) checks current and historical spellings separately. For example, `Lotusfield Healthcare Pvt Ltd` is a former name on two records, while `Lotusfield Healthcare Private Limited` is the registered name of a third company. An exact spelling takes precedence.
- **Names with variations.** With no literal hit, the engine expands whole-word legal abbreviations, handles punctuation and splits known pairs of joined words. Try `Manthan Logistcs Pvt Ltd` or `manthanlogistics`. A full legal name favors matching terms in the supplied positions so an extra “India” does not merge distinct names.
- **Typo tolerance.** [Word prefixes and trigrams](src/search/vocabulary.ts) narrow the vocabulary. Short words can lose all their trigrams after one edit, so a fallback checks words of similar length. [Bounded edit distance](src/search/distance.ts) allows one edit at four to eight characters and two at nine or more, capped at two across a name. Adjacent swaps count as one. Shorter queries rely on literal fragments or prefixes.
- **Identity.** Every query term must match within the same current or historical name. Each CIN appears once, with the strongest explanation if both names match.
- **Company numbers.** A complete CIN uses exact lookup. Fragments use substring matching. For a near-complete number with no hit, the page offers one-edit alternatives within the selected filters. Try `U26441RJ1988PLC100138`. The input changes only after you select a suggestion.

## Why a result appears

[Ranking](src/search/ranking.ts) uses the same evidence as the line beneath each CIN. Exact spelling comes first, followed by normalized names, complete words, word prefixes, inner fragments and close spellings. For example, `Manthan Logistcs Pvt Ltd` produces a spelling match. `Harbourly Electricals Private Limited` finds a current name and a former name, in that order.

Within each category, the engine prefers fewer edits, then current names and fewer extra words. The registered name and CIN settle remaining ties consistently. Status and paid-up capital never boost relevance.

[Distinguishing fields](src/search/distinguish.ts) are calculated after filters and before pagination. Within each shared registered name, the page highlights state when it varies. For any remaining ties, it checks status, incorporation date and finally CIN. With **Telangana** and **Active** selected for Manthan Logistics Private Limited, only the two incorporation dates need highlighting.

When both filters hide every result, the page counts how many matches a single change would recover. Try **Maharashtra** and **Active** for the same search. Clearing the state reveals four active records. Clearing the status reveals one record in Maharashtra.

## Run the checks

[GitHub Actions](https://github.com/sandeepklr12345-gif/EntityLens/actions/workflows/checks.yml) runs the checks and audits production dependencies for high and critical advisories on pushes to main and pull requests.

With Google Chrome installed, run the full local verification and benchmark after `npm ci`.

```sh
npm run verify
npm run benchmark
```

| Command | What it checks |
| --- | --- |
| `npm test` | Snapshot integrity, parsing, identity, search coverage, index equivalence, URL state and comparison fields |
| `npm run audit:data` | Status counts, names shared across records and current/former name conflicts |
| `npm run evaluate` | Baseline and indexed results across 20 scenarios, plus generated typo trials |
| `npm run check` | Node tests, data audit, search evaluation, TypeScript checks and a production build |
| `npm run test:browser` | Chrome tests against the existing production build in `dist` |
| `npm run verify` | Rebuild and run both the Node and Chrome checks |
| `npm run benchmark` | Exact lookups, mixed traffic, near-CIN misses, broad names and spelling errors |

### Browser coverage

[Playwright tests](browser/directory.test.ts) open the production bundle at eleven viewport widths from 320 to 1,920 pixels. [The browser fixture](browser/site.ts) maps a test origin under `/EntityLens/` to local assets and fails on unexpected requests, console errors or page exceptions. This catches broken asset paths before deployment. After deployment, a separate job checks the public revision and repeats the browser suite over HTTPS in fresh Chrome contexts. To run it yourself, set `ENTITYLENS_LIVE_URL` to `https://sandeepklr12345-gif.github.io/EntityLens/` and run `npm run test:browser`.

The tests cover keyboard focus, browser history, clipboard failure, duplicate names, comparison links, reduced motion, page jumps, invalid queries and filter recovery. Axe scans the directory, selected records and comparison on narrow and wide screens. It also checks the manual copy dialog, filter conflict, no results and CIN suggestions. Automated scans cover selected WCAG A and AA rules. Screen-reader behavior and other browsers still need manual checks.

## How to tell companies apart

| Registered name | State and status | Incorporated | Company number |
| --- | --- | --- | --- |
| Manthan Logistics Private Limited | Telangana · Active | 23 Oct 1997 | U16488TG1997PTC100685 |
| Manthan Logistics Private Limited | Telangana · Active | 5 Dec 2000 | U98736TG2000PTC157129 |

Keep the company number as the identity. Each index maps a key to a list of records. The current and former name indexes retain the source of each hit.

| Fields compared | Shared groups | Companies in those groups |
| --- | ---: | ---: |
| Registered name | 132 | 308 |
| Name and state | 28 | 57 |
| Name, state and status | 8 | 16 |
| Name, state, status and incorporation date | 0 | 0 |

The date breaks every remaining tie in this snapshot. It does not guarantee identity in future data. Of 90 historical name entries, 86 are distinct and 29 also appear as current names.

## Search quality

[The baseline](src/search/baseline.ts) scans company numbers and both name fields in source order, ignoring case and repeated spaces. It applies state and status together. Empty, punctuation-only and over-128-character queries return no candidates. The directory treats a blank query as browsing.

[The scenario set](evaluation/cases.ts) scores **14/20** with this baseline. Exact sets ignore ordering and require all expected identifiers. Ranking cases check the first result or the top five. Repeated identifiers always fail. The six gaps are current-name priority, abbreviations, missing letters, adjacent transpositions, omitted parentheses and a typo in a former name.

For example, searching for **Harbourly Electricals Private Limited** finds two records. The original file lists the former-name match first. The indexed search puts the current name first and keeps the former match visible.

The production directory passes **20/20** on the unchanged scenarios. The [evaluation](evaluation/score.ts) also checks 690 name-to-CIN associations with three deterministic edits each. It deletes, swaps or replaces letters near the middle of the first word. All 2,070 trials placed the intended CIN in the first five on this snapshot. Shared names produce repeated query strings with different expected CINs.

These tests measure regression coverage on fictional records. They do not estimate accuracy on real queries or guarantee that the intended record comes first. CI checks every hand-labelled case and requires at least 95% top-five success on the generated trials.

## Measuring a CIN correction

A near-complete company number can require checking all 600 records. For a single allowed edit, [the matcher](src/search/distance.ts) now scans to the first mismatch, accounts for a replacement, insertion, deletion or adjacent swap, then compares the remaining characters. This avoids allocating distance rows for every candidate. Larger edit budgets still use the bounded matrix algorithm.

[Reference tests](test/distance.test.ts) compare both paths with a full matrix for 14,641 ordered pairs of strings up to four characters long over `abc`, using limits of zero, one and two edits. An ambiguous CIN still requires an explicit choice.

| Local near-CIN benchmark | Median | p95 |
| --- | ---: | ---: |
| Before, `53733a7` | 2.75 ms | 4.10 ms |
| After, `11bde0e` | 0.11 ms | 0.21 ms |

One paired run on Windows with Node 26.13.0 used the four [near-CIN inputs](scripts/benchmark.ts). It alternated which version ran first, warmed up both for 20 rounds and measured 200 rounds each, or 800 searches per version. All four responses matched across versions. These timings exclude rendering and depend on machine load. CI reports timings without enforcing a hardware-specific threshold.

## Scope and limits

- [The importer](src/data/companies.ts) validates the supplied seven-column, unquoted file. A quoted field triggers an explicit error. Use a general CSV parser before accepting other file formats.
- [The exact lookup benchmark](scripts/benchmark.ts) uses three warm-up batches and reports the median of nine measured batches per field. Each batch queries every distinct nonempty value once. Build time is separate. This measures local equality lookups only.
- The directory benchmark warms up for ten rounds, then measures 100 repetitions of 23 requests. It reports median, p95 and maximum latency in Node.js, excluding CSV parsing and React rendering. The 23 requests include broad searches, filtered lookups, invalid input and a near-miss CIN.
- [Snapshot tests](test/distinguish.test.ts) verify all 29 current/former name overlaps and all 132 shared registered names. Highlights apply to identical registered names within a search. Similar spellings alone do not imply common ownership.
