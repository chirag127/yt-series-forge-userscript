---
type: Architecture
description: How yt-series-forge.user.js gathers, ranks, decides and writes series playlists.
tags: [userscript, youtube, architecture]
generated: {by: claude-code, at: 2026-12-07}
---

# Architecture

One file, `yt-series-forge.user.js` (version 2.2.0), runs on `https://www.youtube.com/*`.
It requires the pinned shared core `yt-core-lib-1.4.0.js` (global `Ytk`) for InnerTube, AI, storage and settings.

## Forge loop

1. `seriesTruth(name)` looks up the episode count: TVMaze, then AniList, then TMDB with a key.
2. `gather(name, ui)` searches several phrasings, groups videos by channel and ranks them with `rankChannels`.
3. Further rounds search only the leader's missing episodes until coverage is complete or the round cap.
4. `findExistingPlaylists` offers reusable playlists; `attachSubscribers` adds subscriber counts for display.
5. `decide(ctx, name)` makes one AI call; a deterministic fallback runs when AI fails.
6. `validatePlan` drops IDs that are not real candidates, then the user must confirm before any write.

`qualityScore(covered, total, views)` ranks channels. `forge(presetName)` drives the loop.

## Series gaps report

A read-only report over loaded playlist rows. It uses `Ytk.parseEpisode`, and makes no network, AI or write calls.
The `features.seriesGap` switch controls it. Settings: `seriesGapMinTitles`, `seriesGapBySeason`, `seriesGapShowUnnumbered`.

## Layout

- `yt-series-forge.user.js` - the userscript.
- `tests/series-gap.test.cjs` - JSDOM tests; loads `../../../lib/yt-core/yt-core-lib-1.4.0.js` from the collection checkout.
- `README.md`, `AGENTS.md`, `LICENSE`, `okf/`.
