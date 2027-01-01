# Changelog

## 3.0.3 — 2027-01-01

Synced the following sources from the [live tools](https://smtmachinepro.com/smt-tools/) after regression tests passed.

- wordpress/pages/smt-line-configuration-planner.html
- wordpress/solisn-smt-tools/line-builder.js
- wordpress/solisn-smt-tools/line-catalog.php
- wordpress/solisn-smt-tools/solisn-smt-tools.php

## 3.0.2 — 2026-12-30

Synced the following sources from the [live tools](https://smtmachinepro.com/smt-tools/) after regression tests passed.

- wordpress/solisn-smt-tools/hub.html

## 3.0.1 — 2026-12-29

Synced the following sources from the [live tools](https://smtmachinepro.com/smt-tools/) after regression tests passed.

- wordpress/pages/smt-line-configuration-planner.html

## 3.0.0 — 2026-12-29

### Added

- Machine comparison with 24 catalog entries, equipment ROI, reflow throughput and actual placement speed. The suite now has seven tools.
- Task-specific steps for line planning, bottleneck analysis and used equipment purchasing. Search works inside each route.
- Page source manifest, public SEO fields, directory ItemList, four embedded WebApplication definitions and the original placement illustration.
- Production-script tests for calculations, validation, exports, task ordering, catalog links, structured data and inspection readiness.

### Changed

- Replaced the old three-tool directory template with the current Solisn directory. Refreshed all seven worksheets, aligned new/used values, and added worked examples and cross-links.
- Moved the mobile contact buttons below the tools to keep inputs visible. Included the companion contact plugin and its deployment notes.
- Kept existing public URLs, the three original tool shortcodes, the directory shortcode and the earlier demo tests.

### Upgrade

Update the plugin and the page sources together. Follow [Source and deployment](README.md#source-and-deployment). Existing WordPress pages are not overwritten by plugin activation. Preserve private forms and remap site-specific IDs on other installations.

## 2.5.7

- Connected three independent SMT engineering tools with optional, confirmed parameter transfers.
- Added catalog-backed line selection, PCB dimension checks and preliminary machine-body layout.
- Added contextual field help and guided equipment selection.
- Added branded A4 browser-print reports for capacity, line configuration and inspection; no registration required.
- Fixed report headers to show the SOLISN wordmark independently of image loading.
- Protected existing inspection drafts and suppressed duplicate completion events when restoring a draft.

Related SEO plugin: `solisn-tool-schema` 1.0.2 adds WebApplication structured data for the line planner alongside the two existing tools.

Validation: source-level calculation and interaction regression tests, PHP/JS syntax checks, live HTTP checks and structured-data inspection were completed. Full live-browser and PDF visual acceptance remain outstanding.

[Live tools](https://smtmachinepro.com/smt-tools/) | [WordPress source](wordpress/solisn-smt-tools/)
