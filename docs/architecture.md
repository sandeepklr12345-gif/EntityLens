# How EntityLens finds a company

The directory must keep separate legal entities visible even when they share a name. In this snapshot, 308 of 600 records share a registered name with another record. Even after grouping by name, state and status, eight groups still contain two companies each. Every selection, deduplication step and comparison uses the full company identification number (CIN).

## Follow a query

Enter **Manthan Logistcs Pvt Ltd**, then choose **Telangana** and **Active**.

1. The [view](../src/ui/useView.ts) reads the query, filters, page and selected CINs from the URL. The [directory](../src/search/directory.ts) rejects oversized or punctuation-only input before retrieval.
2. The [retriever](../src/search/retrieve.ts) checks the literal name and former name indexes. There is no literal hit. Whole-word abbreviations expand to `private` and `limited`. The vocabulary recognizes `logistcs` as one deletion away from `logistics`.
3. The engine starts with the least common candidate terms and checks all terms against one name at a time. A match can come from a single current or former name. Combining pieces of both would create false positives.
4. The [ranker](../src/search/ranking.ts) keeps the best evidence for each CIN. Five records match the intended legal name. Filtering leaves two. [Distinguishing fields](../src/search/distinguish.ts) are calculated across the entire filtered set before pagination. Both companies have the same state and status, so the page highlights their incorporation dates.
5. Compare the two records. One was incorporated in 1997, the other in 2000. The [comparison](../src/ui/comparison.ts) also reveals different CINs, former names and paid-up capital. A shared link records the two full CINs in display order.

## Request flow

```mermaid
flowchart TD
  CSV["Bundled CSV"] --> Validate["Validate 600 records"]
  Validate --> Index["Build indexes once"]
  Input["Query and URL state"] --> Check{"Valid input?"}
  Check -->|No| Hint["Explain the input error"]
  Check -->|Yes| Route{"Query type"}
  Route -->|Blank| All["Browse records"]
  Route -->|Number| CIN["Look up CIN or fragment"]
  Route -->|Name| Name["Search current and former names"]
  Index --> CIN
  Index --> Name
  CIN -->|Miss| Suggest{"Eligible suggestion?"}
  Suggest -->|Yes| Confirm["Require confirmation"]
  Suggest -->|No| Recovery
  CIN -->|Hit| Filter["Apply state and status"]
  Name --> Rank["Rank and deduplicate by CIN"]
  Rank --> Filter
  All --> Filter
  Filter -->|Empty| Recovery["Explain how to recover"]
  Filter -->|Matches| Diff["Highlight differences before paging"]
  Diff --> Compare["Compare selected CINs"]
```

## Engineering decisions

| Decision | Benefit | Cost or limit |
| --- | --- | --- |
| Bundle the validated snapshot with React and Vite | A static build is sufficient for public, read-only data. Keystrokes need no search API. | Every visitor downloads the dataset. Changes require a new build. |
| Map an exact name to a list of records | Literal matches take precedence and all namesakes survive. | Searching a full exact spelling can exclude other legal variants. Shorten the query to broaden it. |
| Index words, prefixes and trigrams | Most spelling comparisons run against a smaller vocabulary. | More startup memory. Short tokens also need a length-based fallback because a single swap can destroy every shared trigram. |
| Require confirmation for near-CIN hits | Someone who mistypes a digit can inspect the proposed company before choosing it. | A complete miss can scan every CIN. A one-edit comparison uses constant extra space. |
| Apply filters after retrieval | The UI can count matches hidden by each filter and offer a useful next action. | Broad queries can still rank a large fraction of the records. |
| Store shareable state in the URL | Reload, Back, Forward and comparison links work without accounts or a database. | URLs can appear in history and hosting logs. Use only public search terms. |

## What would change at larger scale?

Start by measuring transfer size, index construction, memory and slow queries on a representative device. If indexing blocks input, move it to a web worker. If records become private, change frequently or no longer fit a reasonable download, put the [directory contract](../src/search/contracts.ts) behind an authenticated API. Keep filtering and distinguishing-field calculations ahead of pagination. An indexed datastore can resolve exact identifiers and shortlist spelling candidates while the same labelled cases check ranking and identity.

## Release checks

The [workflow](../.github/workflows/checks.yml) validates the snapshot, runs search regressions, builds the app and drives Chrome against the compiled files. Pull requests stop after verification. Main publishes only `dist` to GitHub Pages. A separate read-only job waits for the expected revision and runs the Chrome suite against the public URL. A failed live check flags the release for investigation. It does not roll back automatically.
