---
type: Reference
description: Design decisions in yt-series-forge, taken from the script header, AGENTS.md and README.
tags: [userscript, decisions]
generated: {by: claude-code, at: 2026-12-07}
---

# Decisions

- Quality, not popularity. Channels rank on coverage, per-video views and breadth. Subscribers are display only.
- Reuse before create. An existing channel playlist that covers the series is offered first.
- One AI call, after all gathering. The model cannot invent video or channel IDs; a deterministic fallback exists.
- Validate every proposed ID. Per-channel playlists accept only that channel's videos.
- Explicit confirmation before writes. No deletion. Create calls hold at most 50 videos; the rest is appended.
- One menu entry, `Settings…`. Actions live inside the settings popup or the shared toolbar.
- Separate repo from the playlist toolkit; shared code lives in `yt-core-lib`.
- Series gaps merged in from the standalone Playlist Series Gap script in 2.2.0; it stays read-only.
- Fold-in decision (2026-12-10, repo audit): chirag127/yt-playlist-series-gap-userscript stays a separate, kept repo. It is not archived or deleted, because existing installs auto-update from its raw .user.js URL and deleting it would break them. Forge is the merge target if it is retired later; that needs a live userscript-manager check of the Forge report first.
