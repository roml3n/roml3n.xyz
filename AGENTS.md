<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Case study templating

Case studies in `app/(pages)/work/` are built from shared templates. Reuse them before writing anything new, and keep per-project files to content, data and one-off bands.

- **Defaults apply even when the design doesn't show them.** A Figma frame that leaves out a default is not a request to remove it. Only leave one out when asked.
- **Scroll indicator (default on every case study).** `CaseBody` with `status="end"` renders `ScrollIndicator`, so pages never add it themselves. It lists the titles on the page: `CaseSection`, `CaseSplitSection`, `CaseTextBlock` and `CaseMediaRow section` register on their own. For a custom titled section, spread `sectionAnchor(title)` onto it.
- **Dark bands.** Add `data-section-tone="dark"` (or `sectionAnchor(title, "dark")`) so the indicator turns white over them.
- **Overlay.** Anything that covers the page uses `PageOverlay`.
- **Screens.** Images that open use `ScreenLightbox` with `ShotRow` or `ScreenBox`. A set of same-size images uses a box with `reel: { label }`: its cover changes every 3s and it opens into a grid. Name the button after what it opens ("View concepts"), and stagger neighbours with `offset`.
