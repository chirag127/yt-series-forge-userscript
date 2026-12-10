> Maintained in [chirag127/yt-series-forge-userscript](https://github.com/chirag127/yt-series-forge-userscript). [Install](https://raw.githubusercontent.com/chirag127/yt-series-forge-userscript/main/yt-series-forge.user.js) · [Catalog](https://chirag127.github.io/userscripts/)

# YT Series Forge

Forge series playlists, or inspect an existing playlist for missing and duplicate episodes.
Version **2.2.0** adds the read-only **Series gaps** report previously offered by Playlist Series Gap.
Forging still ranks channels by video quality and coverage, offers existing playlists for reuse,
and makes one final AI decision when AI is configured. New playlists always require confirmation.

**Separate repo on purpose** — this is a different job from the playlist toolkit. It shares storage,
the single AI key and the whole InnerTube layer via
[`yt-core-lib`](https://github.com/chirag127/yt-core-lib), so nothing is duplicated.

## Install

Read the [install guide](https://github.com/chirag127/userscript-install-guide), then:

```
https://raw.githubusercontent.com/chirag127/yt-series-forge-userscript/main/yt-series-forge.user.js
```

## How it works — the loop

```
1. series name
2. metadata: how many episodes exist?        TVMaze → AniList → TMDB
3. ROUND 1  search N phrasings → merge → group by channel →
            score every channel → find the leader's missing episodes
4. ROUND 2+ search missing episodes until coverage is complete or the round cap
5. look for existing playlists; fetch subscribers for display only
6. one final AI decision with gathered context (deterministic fallback if unavailable)
7. validate candidate IDs → preview coverage and warnings → confirm → reuse/create
```

It stops early when coverage is complete. Every round and every score is printed, so the decision is
auditable rather than a black box.

## Channel scoring

```
coverage = min(covered / totalEpisodes, 1)  (or min(covered, 40) / 40 without metadata)
score = round(coverage × 70 + log10(views / covered + 1) × 10
              + min(covered, 40) × 0.5)

Channels sort by distinct covered episodes first, then score.
Subscriber counts are display-only, never ranking inputs.
```

## Episode truth, not guesswork

| Source | Key needed | Used for |
|---|---|---|
| **TVMaze** | none | `/search/shows?q=` → `/shows/:id/episodes`, full episode list |
| **AniList** | none | GraphQL `Media.episodes`, fallback anime lookup after TVMaze |
| TMDB | free key (optional) | only if you add one in settings |

TVMaze data is CC BY-SA and this script credits it in the playlist description. With no metadata
match the loop runs a single round and says so, instead of inventing a target.

## Settings and actions

There is exactly one userscript context-menu entry: **Settings…**. It opens the core popup with
Forge options, gap detection options, and the AI connection section. Actions inside the popup:

- **Forge a series now** — gather, decide, preview, then ask before writing.
- **Check the episode count for a series** — metadata lookup only.
- **Reset the search phrasings** — restore the default queries.
- **Series gaps** — inspect loaded playlist rows without network, AI, or playlist writes.

The **Series gaps** button also joins the shared toolbar on playlist pages and watch sidebars,
including after YouTube in-app navigation. The existing `features.seriesGap` switch controls only
this report, not Forge.

The core owns AI settings and storage. Userscript managers can isolate GM storage between scripts;
a common key prefix alone does not guarantee cross-script sharing or migration.

## Series gaps — loaded rows only

Scroll the playlist to load more rows before trusting a gap, then click **Series gaps**.
Legacy playlist rows, watch-sidebar rows, and modern lockups are supported. Episode parsing uses
`Ytk.parseEpisode`; unparseable titles are counted and skipped, never assigned invented numbers.

- Only holes between the lowest and highest observed episode are reported. `[2, 4, 4]` reports
  missing **3** and duplicate **4**, not missing 1.
- Seasons are grouped separately by default; titles without a season go into **Season unknown**.
- Duplicate details show up to 12 titles per group, with an omitted-row count.
- Optional unnumbered details show up to 20 titles, with an omitted-row count.

| Setting | Default | Behavior |
|---|---|---|
| `seriesGapMinTitles` | 3 | Minimum numbered titles across loaded rows; clamped to 2–50 |
| `seriesGapBySeason` | true | Separate seasons; turn off to pool episode numbers |
| `seriesGapShowUnnumbered` | false | List titles the shared parser could not number |

These existing Gap setting keys are retained when present in Forge's accessible storage. Saving
Forge settings preserves gap options and unrelated stored settings.

**Upgrading from standalone Playlist Series Gap:** disable that standalone script in your manager
after verifying Forge's report, or both scripts can add a button. Its repository/history are not
deleted by this change. If your manager isolates storage, copy your three detection preferences
into Forge manually; this release does not silently migrate or disable other installations.

## Safety

- One playlist per channel, created only after an explicit confirm that shows title, count, coverage.
- AI-proposed video ids are re-validated: ids not in the real candidate set are dropped.
- Capped at 50 videos per create call, remainder appended in bursts.

## Known limits

- Coverage is measured from **episode numbers in titles**. A channel that uploads "Part 1/2" per
  episode, or never numbers them, will under-report coverage.
- Metadata lookup matches on the name you type. Renamed or regional titles may miss.
- TVMaze is rate-limited per IP; repeated runs may briefly get 429.

## Verification

From the userscripts collection checkout (with its existing JSDOM dependency installed):

```bash
node --test scripts/yt-series-forge/tests/series-gap.test.cjs
node --check scripts/yt-series-forge/yt-series-forge.user.js
npm run lint
```

The gap tests load the actual pinned core and userscript in JSDOM. They cover observed ranges,
season grouping, insufficient data, skipped titles, detail caps, both row formats, SPA mounting,
settings persistence, feature disabling, and the single menu entry. They make no live requests.
A live userscript-manager check on a known-gap playlist and watch sidebar is still required
before claiming browser compatibility or retiring the standalone installation.

## License

MIT
