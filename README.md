# Solisn SMT Tools

Free, open-source SMT engineering and equipment procurement tools by [Solisn](https://smtmachinepro.com/), a supplier of new and used SMT equipment and turnkey SMT & DIP production lines.

**[Open the live SMT tools](https://smtmachinepro.com/smt-tools/)** — no registration or email required.

## Connected engineering workflow

| Step | Tool | What it does |
| --- | --- | --- |
| 01 | [SMT Capacity Calculator](https://smtmachinepro.com/smt-tools/capacity-calculator/) | Quick, advanced and target capacity calculations, bottlenecks and A/B placement capacity comparison |
| 02 | [SMT Line Configuration Planner](https://smtmachinepro.com/smt-tools/smt-line-configuration-planner/) | Production requirements, catalog equipment selection, panel-size checks, nominal placement capacity, machine-body layout |
| 03 | [Used SMT Equipment Inspection Checklist](https://smtmachinepro.com/smt-tools/used-smt-inspection-checklist/) | Equipment-specific checks, critical risks, evidence notes and inspection status |

Each tool can be used independently. Optional same-tab handoffs transfer only relevant requirements or model names after user confirmation. Existing inspection drafts are protected.

Export CSV or open a branded A4 report (with a fixed SOLISN wordmark) and use your browser's Print / Save as PDF option. Line reports include the current selected equipment and layout where available. No account is required.

## Engineering methodology

- **Capacity:** parallel placement machines share an assigned workload; sequential stages can have different workloads. The lowest nominal station rate limits modeled throughput. Advanced and target modes account for operating efficiency, planned changeover and per-pass yield. Two identical passes assume a shared line.
- **Line configuration:** the daily good-board target is rounded up. Nominal placement demand accounts for the front and back component counts; station throughput includes panel passes. Published machine-body dimensions and listed PCB limits are preliminary checks, not installation or compatibility certification. Unknown dimensions remain unknown.
- **Inspection:** critical checks must pass and failed or unresolved checks must be addressed. Record evidence for the exact physical unit; qualified technicians must conduct powered and safety tests under OEM procedures.

Estimates are not guarantees of output, availability, machine condition or acceptance. Product-specific details are linked to the public catalog. See each live tool's assumptions and limitations.

## Source and deployment

The deployed WordPress plugin is in [wordpress/solisn-smt-tools/](wordpress/solisn-smt-tools/). Current version: **2.5.7**.

```text
wordpress/solisn-smt-tools/
  solisn-smt-tools.php    WordPress shortcodes and assets
  capacity.html          Capacity calculator
  planner.html           Line configuration interface
  inspection.html        Used equipment inspection
  hub.html               Tool library
  tools.js               Capacity and inspection logic
  planner.js             Line planning logic
  line-builder.js        Catalog selection and layout
  line-catalog.php       Curated public product specifications
  placement-models.js    Reference placement speeds
  tool-handoff.js        Session-scoped parameter handoff
  professional-report.js Branded browser-print A4 reports
  feedback.js            Optional feedback
  tools.css              Shared styling
```

The root static demo (`index.html`, `app.mjs`, `core.mjs`) is an earlier implementation, not the complete current WordPress plugin.

Install the plugin directory under `wp-content/plugins/` and activate it. The catalog-backed planner uses published WooCommerce product IDs from the Solisn site; adapt the catalog deliberately for another site. The shortcodes are `[solisn_hub]`, `[solisn_capacity]`, `[solisn_planner]` and `[solisn_inspection]`.

## Development checks

Run JavaScript syntax checks and PHP lint against changed plugin files. The root demo's existing `node test.mjs` tests do not cover the current WordPress UI. Test the live plugin separately, including cross-tool imports, CSV/print output, mobile layouts and consent-controlled analytics.

## Privacy

Calculation and report generation run in the browser. Drafts and temporary handoffs use browser storage. Optional feedback and inquiries are shared only when submitted or sent; consent-controlled analytics records tool interactions, not report contents. Review the [privacy policy](https://smtmachinepro.com/privacy-policy/) for the live website.

## License and contact

[MIT](LICENSE). Website: https://smtmachinepro.com/ · Email: sales@smtmachinepro.com

## Feedback and issues

For bug reports, calculation discrepancies, or suggestions, open a [GitHub issue](https://github.com/wenyiyi/solisn-smt-tools/issues). Please include the tool, steps and sample inputs, expected and actual results, and browser. Issues are public; omit confidential production data.
