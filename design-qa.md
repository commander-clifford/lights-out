# Lights Out QA — 2026-08-19

## Flows checked

1. **Sandbox** — the board accepts taps before a level is selected; one center tap flips the expected cross of five pads.
2. **Sandbox reset** — a reset clears the sandbox and finishes on the normal win-ripple state.
3. **Pack library** — Levels opens a contained ten-pack library; the close action works; First Light opens a 25-level grid.
4. **Level flow** — Level 1 starts, completes from its center move, then advances into Level 2; Reset restores the current level.
5. **Runtime health** — no browser warnings or errors after the flow; unit tests and production build pass.

## Fixes made during QA

- Kept the pack library inside the console frame.
- Made the pack panel opaque and its heading readable.

## Reference alignment

- Moved the display above the title to match the device hierarchy.
- Rebuilt the four main controls as a labeled icon row, using real SVG assets for Power, Start, Reset, and Levels.
- The current violet, silver, yellow, and tactile-pad direction now matches the selected reference at the interaction-screen level.

## Evidence limits

Screenshot review cannot prove keyboard traversal, reduced-motion behavior, or device touch latency. Those need dedicated manual/device checks.

## Final result: passed
