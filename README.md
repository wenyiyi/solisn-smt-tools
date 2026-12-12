# Solisn SMT Tools

**Free, open-source SMT engineering and procurement tools by [Solisn](https://smtmachinepro.com/).**

Solisn (Shenzhen Solisn technology) was founded in 2003 and supplies new and used SMT equipment, spare parts, and turnkey SMT/DIP line solutions.

## Included tools

### SMT Capacity Calculator

Estimate nominal and effective board throughput, identify bottlenecks, and export a plain-text report.

Inputs: components per PCB, boards per panel, machine placement CPH, printer cycle time, reflow capacity, optional SPI/AOI capacity, operating efficiency, first-pass yield, scheduled hours, and planned changeover time.

Method: convert each active station to boards/hour; the lowest throughput is the nominal line bottleneck. Effective hourly output = nominal throughput × operating efficiency × first-pass yield. Daily output = effective hourly output × (scheduled hours − planned changeover hours).

**Important limitation:** Sequential placement machines may split the component workload. The current version assumes each placement station must place all components and can underestimate capacity when tasks are distributed. Do not use this estimate as a production guarantee; validate actual workloads and equipment configurations.

### Used SMT Equipment Inspection Checklist

15 inspection questions grouped by machine identification, safety, condition, operation, equipment-specific checks, and commercial terms. Record Pass / Fail / Pending, plus N/A for noncritical questions, with free-text evidence and a TXT export.

The tool blocks a ready state when any critical item is unresolved or any checked item fails. It is a buying aid, **not** a safety certification, equipment acceptance certificate, or replacement for trained technicians and OEM testing.

## Run locally

No framework or build step required. Use a static web server so browser ES modules work:

```bash
python3 -m http.server 8000
# Open http://localhost:8000/
```

## Tests

Requires Node.js 18 or newer:

```bash
node --check core.mjs
node --check app.mjs
node --check test.mjs
node test.mjs
```

The repository includes GitHub Actions for syntax checks and nine core assertions.

## Project structure

```text
index.html                  Single-page English UI and crawlable methodology
app.mjs                     Browser interactions and TXT downloads
core.mjs                    Capacity engine and inspection rules
test.mjs                    Core assertions
.github/workflows/ci.yml    Automated checks
LICENSE                     MIT License
```

## Deployment / SEO

Deploy the static files together over HTTPS. WordPress integration should load the JS module through an approved theme/plugin asset enqueue; do not paste raw scripts into a page editor that sanitizes HTML.

For search engines, provide a crawlable methodology, original calculation examples, relevant internal links, accurate meta description, and a valid canonical URL. Add SoftwareApplication schema only when the corresponding public tool page is deployed and its visible functionality can be verified. Do not invent ratings, prices, machine test results, or certifications.

The tools do not collect or transmit input data to Solisn. Reports are generated locally in the browser.

## License

[MIT](LICENSE). Copyright © 2026 Shenzhen Solisn technology.

## Contact

Website: https://smtmachinepro.com/ · Email: sales@smtmachinepro.com
