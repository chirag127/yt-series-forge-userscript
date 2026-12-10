# yt-series-forge

Read the collection [AGENTS.md](../../AGENTS.md) first.

## Product and boundaries

`yt-series-forge.user.js` gathers series metadata, searches and channel coverage before one final AI decision. It can reuse existing playlists, propose per-channel playlists, and optionally assemble a cross-channel complete playlist. Its loaded-playlist series-gap report is read-only.

- Keep shared InnerTube, AI, storage and settings helpers in the required `yt-core-lib`; the script pins `yt-core-lib-1.4.0.js` in its metadata.
- Keep one userscript-manager menu entry, `Settings…`, opening `Ytk.openSettings`. Forge actions belong inside that popup or the shared toolbar, not additional menu entries.
- Metadata lookup order is TVMaze (keyless), AniList, then TMDB only with a supplied key. Preserve TVMaze's CC BY-SA attribution requirement when using its data; do not assume a generated description already supplies the credit.
- Preserve deterministic quality ranking in `qualityScore(covered, total, views)`: `round(coverage * 70 + reach * 10 + min(covered, 40) * 0.5)`, where coverage is `min(covered / total, 1)` with a known total, otherwise `min(covered, 40) / 40`; reach is `log10(views / covered + 1)` when per-episode views are positive, otherwise zero. Subscriber count is context only, never a ranking input.
- Keep gathering deterministic and make the final AI decision only after gathering. The model may propose playlists and episode order; it cannot invent video or channel IDs. Preserve the deterministic fallback when AI fails.
- Validate every proposed ID against real candidates. Per-channel playlists accept only that channel's videos; the optional cross-channel playlist accepts only known candidate IDs and deduplicates episode numbers. Report rejected proposals.
- Do not write without explicit confirmation showing playlist titles, counts and coverage. Keep creation non-destructive: no deletion.
- Build UI without `innerHTML`; surface errors and handle rejected promises.

## Known limits

Coverage comes from episode numbers in titles, so unnumbered uploads under-report coverage. TVMaze rate limits can return HTTP 429. Loaded-row gap analysis is not a full-playlist scan.

## Verification

Run `node --check yt-series-forge.user.js` and `node --test tests/series-gap.test.cjs` from this repository. These are local checks, not installation or upstream-service evidence. With separate authorization, verify the settings entry, read-only gap report, candidate validation, confirmation cancellation and playlist outcomes on a throwaway playlist.

## Why this file remains

The quality formula, single final AI decision, candidate validation and explicit write confirmation protect this script's ranking and account-write contract; the collection guide does not define them.
