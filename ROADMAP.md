# Roadmap

This is the current delivery plan. Historical requirements and sequencing proposals are retained under [docs/design](./docs/design/README.md).

## Implemented alpha foundation

- [First public alpha](https://github.com/kong75/visual-html-editor/releases/tag/v0.1.0-alpha.1) of core, deck, React, and the local file CLI on npm.
- Controlled React integration, typed controller events, and external-update policies.
- Mixed-text wording edits with bold, italic, underline, and strikethrough formatting.
- Reviewed HTML and deck import, nested layer selection, and drag/resize operations.
- Packed consumer checks, declaration-graph snapshots, package-size budgets, and versioning guidance.
- Configured Chromium, Firefox, and WebKit CI, plus React-major and Node-runtime consumer jobs.
- Contributor documentation and focused internal React modules.
- Inline live editor on the landing page and HTML change review for applied edits and drafts.

Configured checks describe repository automation; passing release evidence comes from a run on the release commit.

## Alpha follow-up

- Repeat the [registry smoke tests](./RELEASING.md) on each coordinated release.
- Observe first-time users trying the walkthrough and live editor. Check whether they can make a first edit unaided, identify exactly what changed in Review changes and export their own HTML. Record time to first edit, mistakes and requests for help. Use their feedback to refine both features.
- Collect real host integrations and representative customer-supplied fixtures.
- Add deterministic compatibility diagnostics for unsupported or partially editable HTML.

## Beta

- Link editing controls and rich clipboard import.
- Layer locking, ordering controls, and interaction customization.
- Composable inspector controls and React primitives.
- External stylesheet policy and multi-file workspace experiments.
- Snapping, alignment guides, rotation, and image crop controls.

## 1.0

- Compatibility and migration commitments exercised by independent integrations.
- Stable extension boundaries.
- Independent security and accessibility review.
- Representative performance characterization beyond the existing browser budget.
