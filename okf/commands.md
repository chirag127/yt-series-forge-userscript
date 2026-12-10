---
type: Playbook
description: Local offline checks for yt-series-forge and their healthy output.
tags: [userscript, testing, commands]
generated: {by: claude-code, at: 2026-12-07}
---

# Commands

Run from this folder inside the userscripts collection checkout. The test needs `jsdom` from the collection and the core file at `../../lib/yt-core/`.

## Syntax check

```bash
node --check yt-series-forge.user.js
```

Healthy output: nothing, exit code 0. Verified 2026-12-10.

## Gap report tests

```bash
node --test tests/series-gap.test.cjs
```

Healthy output ends with (verified 2026-12-10):

```text
ℹ tests 10
ℹ pass 10
ℹ fail 0
```

The tests make no live requests. They are not proof of browser or userscript-manager behavior.

## Lint

`npm run lint` from the collection root, as the README states. On 2026-12-10 it failed only in the collection test `tests/submodules.test.mjs`, because other script submodules were not initialized in that checkout; nothing in this script failed.
