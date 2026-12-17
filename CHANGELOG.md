# Changelog

## 2.5.7 — current WordPress plugin

- Connected three independent SMT engineering tools with optional, confirmed parameter transfers.
- Added catalog-backed line selection, PCB dimension checks and preliminary machine-body layout.
- Added contextual field help and guided equipment selection.
- Added branded A4 browser-print reports for capacity, line configuration and inspection; no registration required.
- Fixed report headers to show the SOLISN wordmark independently of image loading.
- Protected existing inspection drafts and suppressed duplicate completion events when restoring a draft.

Related SEO plugin: `solisn-tool-schema` 1.0.2 adds WebApplication structured data for the line planner alongside the two existing tools.

Validation: source-level calculation and interaction regression tests, PHP/JS syntax checks, live HTTP checks and structured-data inspection were completed. Full live-browser and PDF visual acceptance remain outstanding.

[Live tools](https://smtmachinepro.com/smt-tools/) | [WordPress source](wordpress/solisn-smt-tools/)
