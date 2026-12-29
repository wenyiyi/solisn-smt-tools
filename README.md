# Solisn SMT Tools

[Open the tool directory](https://smtmachinepro.com/smt-tools/) · [Release notes](CHANGELOG.md) · [Report an issue](https://github.com/wenyiyi/solisn-smt-tools/issues)

Seven free browser tools for PCB assembly, production planning and equipment purchasing. No registration is required. **Version 3.0.0** includes the WordPress plugin, the page content, companion styles and the public page configuration used by [Solisn](https://smtmachinepro.com/).

## Choose a workflow

- **Plan a new line** — Estimate capacity → configure equipment → compare models → check the investment.
- **Find a bottleneck** — Measure placement speed → check reflow throughput → compare station capacities.
- **Buy used equipment** — Compare models → calculate ROI → document inspection evidence.

The directory changes the order and instructions for each task. Its search narrows the selected task. The tools work independently. Only the original capacity, planner and inspection tools support confirmed same-tab handoffs. A selected route does not automatically copy data between all seven tools.

| Tool | Inputs and results |
| --- | --- |
| [SMT Capacity Calculator](https://smtmachinepro.com/smt-tools/capacity-calculator/) | Estimate hourly and daily output, compare placement scenarios or work back from demand. |
| [SMT Line Configuration Planner](https://smtmachinepro.com/smt-tools/smt-line-configuration-planner/) | Plan equipment quantities, review panel limits and export a preliminary layout. |
| [SMT Machine Comparison](https://smtmachinepro.com/smt-tools/machine-comparison/) | Compare two or three compatible entries from a snapshot of 24 catalog models. Open the linked listings to confirm options. |
| [Pick and Place Speed Calculator](https://smtmachinepro.com/smt-tools/placement-speed-calculator/) | Use a timed run to distinguish effective CPH from running CPH. |
| [Reflow Oven Throughput Calculator](https://smtmachinepro.com/smt-tools/reflow-oven-calculator/) | Compare conveyor throughput with incoming panels and check heated travel time. |
| [SMT Equipment ROI Calculator](https://smtmachinepro.com/smt-tools/equipment-roi-calculator/) | Compare new and used equipment using payback, total ROI, NPV, IRR and annual cash flows in USD. |
| [Used SMT Equipment Inspection Checklist](https://smtmachinepro.com/smt-tools/used-smt-inspection-checklist/) | Record evidence and unresolved checks for seven equipment types. |

All tools offer CSV and browser printing. The original three tools also include branded A4 reports. Actual print pagination depends on browser settings.

## How to interpret results

- **Capacity and layout.** Parallel machines share work at a station. A sequential line is limited by its slowest stage. Advanced and target estimates include planned changeover, operating efficiency and per-pass yield. Two passes share a line. The planner rounds daily demand up and considers both sides. Check PCB limits against the exact configuration. Machine-body dimensions exclude access space, utilities and other installation constraints.
- **Placement and reflow.** Divide total placements by elapsed hours for effective CPH. Exclude stops for running CPH. Do not count downtime twice. At 750 mm/min with 250 mm panel pitch, one uninterrupted lane passes 180 panels/hour. Thermal profiling on a representative board is still necessary.
- **Investment.** Use incremental margin, not gross sales. Simple payback excludes resale. ROI and NPV include terminal resale. Calculations assume constant annual savings, year-end cash flows and no tax or financing effects. No IRR or no payback within the horizon is possible.
- **Procurement.** Confirm linked model specifications and installed options with the supplier. Critical inspection items must pass. A checklist does not certify machine acceptance or safety. Have qualified technicians perform powered tests under OEM procedures.

## Source and deployment

[wordpress/pages.json](wordpress/pages.json) maps all eight public URLs to their source, production page IDs, excerpts and explicit Rank Math fields. Empty metadata objects use site defaults. The four new tools are embedded in the WordPress pages. Installing the plugin alone does not create those pages.

1. Stage and back up the destination. Install [solisn-smt-tools](wordpress/solisn-smt-tools/) under `wp-content/plugins/` and activate it. The planner uses published WooCommerce IDs in `line-catalog.php`. Map them to your catalog before deploying elsewhere.
2. Create the directory and seven child pages at the manifest paths. Import only the tool content from the referenced files in the WordPress code editor with an account permitted to save scripts. Preserve any existing site-specific forms and footer blocks. The directory source is [hub.html](wordpress/solisn-smt-tools/hub.html). Use its HTML block or the plugin's `[solisn_hub]` shortcode once. The three older pages embed `[solisn_capacity]`, `[solisn_planner]` and `[solisn_inspection]`.
3. Adapt the page IDs in CSS and the plugin enqueue list, URLs, media and contact links to the destination. The [original banner PNG](wordpress/assets/solisn-smt-tools-placement-nozzle.png) is an AI-generated illustration. The live block uses its optimized 1600 × 640 WebP derivative. Keep the layout and catalog images separate from technical evidence.
4. [solisn-tool-schema](wordpress/solisn-tool-schema/) integrates the original three apps with Rank Math. The four new pages include WebApplication JSON-LD directly. The directory includes a CollectionPage with seven ItemList entries. Avoid adding duplicate markup. [solisn-floating-contact](wordpress/solisn-floating-contact/) is optional, uses the Solisn contact details and integrates with the site's own inquiry UI. On narrow screens the buttons move out of the way of tool inputs.
5. Check the published page source after caching. Confirm one H1, self-referencing canonical URLs, all task routes, numeric inputs, saved drafts, CSV, print previews, and mobile forms. Some editors filter inline scripts and styles.

The repository contains public tool code and settings. It excludes customer records, live form definitions, private feedback, credentials and unrelated WordPress configuration. Analytics, the theme and the site's inquiry backend are external integrations. The root static demo (`index.html`, `app.mjs`, `core.mjs`) predates the WordPress version.

## Automatic releases

[Sync live SMT tools](https://github.com/wenyiyi/solisn-smt-tools/actions/workflows/sync.yml) checks production at minutes 17 and 47 of every hour. GitHub can delay scheduled runs. Use **Run workflow** on `main` for an immediate check. The direction is WordPress → GitHub. The workflow cannot deploy to WordPress or roll back a live edit.

The read-only [export plugin](ops/solisn-tools-export.php) uses GitHub OIDC and the JWT library bundled with the site's Google Site Kit plugin. It accepts this repository's `main` sync workflow only. It exports the seven published pages, the first HTML block of the directory, selected SEO fields and the listed tool, schema and contact sources. The live directory block supplies `hub.html`. Media uploads, the product database, inquiries, drafts and unrelated plugins are outside the snapshot. Review any new file or URL manually before extending the allowlist. Keep credentials and private data out of these public files.

A changed snapshot runs [the same checks as CI](ops/check.sh) in a separate read-only job. A clean runner re-reads production and compares the tested digest before pushing the commit and patch tag together. It updates this version, the changelog and the GitHub Release. The WordPress plugin header follows the installed plugin independently. Unchanged snapshots produce no release.

On failure, inspect the failed step in Actions. Fix an invalid source on the site, then re-run from **Run workflow**. If a tracked WordPress file changed directly in Git, reconcile it with production and review its [baseline](ops/baseline.json) before re-enabling sync. A failed release after a successful tag push is retried using that tag. Disable the workflow in Actions to pause polling.

## Tests

Run from the repository root with Node.js 22 and PHP 8. No npm packages are required.

```sh
bash ops/check.sh
```

The script lints PHP and JavaScript and runs the original demo assertions, snapshot checks and offline release simulations. The tests under [tests/](tests/) execute shipped calculations and page scripts, including the directory routes, catalog, input validation and CSV generation. The lightweight form stubs do not test browser rendering, print pagination, WooCommerce availability or delivery of real inquiries.

## Privacy, feedback and license

Calculations run in the browser. Some drafts and handoffs use browser storage. Feedback and inquiries are sent only when submitted. See the [live privacy policy](https://smtmachinepro.com/privacy-policy/).

For bugs, open a [GitHub issue](https://github.com/wenyiyi/solisn-smt-tools/issues) with the tool, browser, sample inputs, steps and expected versus actual results. Omit confidential production data. [MIT license](LICENSE) · [Solisn](https://smtmachinepro.com/) · sales@smtmachinepro.com
