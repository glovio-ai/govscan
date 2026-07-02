# @glovio/a11y-scanner

Open-source accessibility scanner. Point it at a URL or a `sitemap.xml`; it runs
[axe-core](https://github.com/dequelabs/axe-core) across the pages, maps each
finding to its WCAG 2.1 success criterion, and writes a JSON report and a
human-readable HTML report. Use it as a CI gate or to seed an accessibility
conformance report (ACR).

## Install

```bash
npm install -g @glovio/a11y-scanner
npx playwright install chromium
```

## Usage

```bash
a11y-scanner --url https://example.gov --out ./report
a11y-scanner --sitemap https://example.gov/sitemap.xml --out ./report --max-violations 0
```

- `--url <url...>` one or more pages
- `--sitemap <url>` scan every page listed in a sitemap
- `--out <dir>` where to write `report.json` and `report.html` (default `a11y-report`)
- `--max-violations <n>` exit code 1 when total failing elements exceed `n` (use `0` for a strict CI gate)

## As a library

```typescript
import { AxeEngine, runScan, renderHtml } from '@glovio/a11y-scanner';

const engine = new AxeEngine();
const report = await runScan(engine, ['https://example.gov'], {
  now: () => new Date().toISOString(),
  scannerVersion: '0.1.0',
  axeCoreVersion: '4.12.1',
});
await engine.close();
```

## Generate a conformance report (ACR)

An Accessibility Conformance Report (ACR) maps every WCAG 2.1 Level A & AA success criterion to a conformance level (Supports / Partially Supports / Does Not Support / Not Applicable / Not Evaluated).

**From a live scan:**

```bash
a11y-scanner --url https://example.gov --acr --product "Example Site" --out ./report
```

This writes `report.json`, `report.html`, `acr.md`, and `acr.html` to `./report`.

**From a saved `report.json` (no browser required):**

```bash
a11y-scanner --from-report ./report/report.json --acr --product "Example Site" --out ./acr-out
```

**With manual evaluation input:**

```bash
a11y-scanner --from-report ./report/report.json --acr --manual ./manual.json --out ./acr-out
```

`manual.json` is a JSON array of `ManualEntry` objects:

```json
[
  { "criterion": "2.1.1", "conformance": "Supports", "remarks": "Verified with keyboard testing." },
  { "criterion": "1.3.4", "conformance": "Supports", "remarks": "Orientation is not restricted." }
]
```

**ACR options:**

- `--acr` — emit `acr.md` + `acr.html` alongside the scan report
- `--from-report <path>` — build ACR from an existing `report.json`; does not launch a browser and does not require `--url`
- `--manual <path>` — JSON file of `ManualEntry[]` for manual/human evaluation input
- `--product <name>` — product name for the ACR (default: first `--url` hostname or `'Scanned site'`)
- `--evaluator <name>` — evaluator organization name (default: `'Glovio, LLC'`)

> **Important:** Automated results never assert "Supports". Automation can only detect failures ("Does Not Support") or report no signal ("Not Evaluated"). Only human-provided manual entries may assert "Supports" or "Partially Supports". A clean automated scan does not mean a page is accessible or conformant.

## Cohort / "State of Accessibility" report

Scan many sites at once and produce an **anonymized aggregate report** — modeled on the WebAIM Million: how many sites have detectable WCAG failures, the most common issues by success criterion, average issues per site. No individual site is named in the output.

**Scan a fleet of URLs from a file:**

```bash
a11y-scanner --fleet urls.txt --cohort "Maryland local-gov homepages" --out ./agg-report
```

`urls.txt` is a newline-delimited list of URLs (blank lines and lines starting with `#` are skipped). This writes `aggregate.md` and `aggregate.html` to `--out`.

**From a saved `report.json` (no browser required):**

```bash
a11y-scanner --from-report ./multi.json --aggregate --cohort "My cohort" --out ./agg-report
```

Use this to aggregate a previously-saved multi-page `report.json` without re-scanning. This is also the browser-free CI path.

**Aggregate report options:**

- `--fleet <file>` — newline-delimited file of URLs to scan; produces `aggregate.md` + `aggregate.html`
- `--cohort <label>` — human-readable label for the cohort (default: `'Scanned sites'`)
- `--from-report <path> --aggregate` — build the aggregate report from a saved `report.json` without launching a browser
- `--out <dir>` — output directory (default: `a11y-report`)

> **Output is aggregate and anonymized.** No individual site URL or name appears in `aggregate.md` or `aggregate.html`. Framing reflects automated scan results ("automated scan detected X across N sites"), not legal conformance determinations.

## Build an outreach prospect list (internal)

Scan a fleet of public homepages and produce a **ranked prospect table** combining accessibility issue counts with a CMS fingerprint (Drupal 7 end-of-life is weighted heavily as a migration opportunity). Output includes real site URLs — this is for **internal qualification only, not for publishing**.

**Scan a list of URLs from a file:**

```bash
a11y-scanner --prospect urls.txt --out ./prospects
```

`urls.txt` is a newline-delimited list of URLs (blank lines and lines starting with `#` are skipped). This writes `prospects.csv`, `prospects.md`, and `prospects.json` to `--out`.

**Prospect options:**

- `--prospect <file>` — newline-delimited file of URLs to scan; produces a ranked prospect list
- `--out <dir>` — output directory (default: `a11y-report`)

**Priority scoring (0–100):**

- Accessibility element count contributes up to 50 points (`min(a11yElements, 50)`).
- Drupal 7 detected: +40 (end-of-life platform — migration opportunity).
- 5+ distinct violated WCAG rules: +10.
- Sites that failed to scan: priority 0, listed last.

> **Internal use only.** Output retains real site URLs. Accessibility findings are described as "automated-detected" — not as legal non-conformance determinations. For a published anonymized cohort report, use `--fleet` instead.

## What this proves — and what it does not

Automated tools detect only a subset of WCAG success criteria. **A clean scan does
not mean a page is accessible or conformant**, and a finding count is not a legal
conformance determination. A complete determination requires manual and
assistive-technology (screen reader, keyboard) testing. Treat this tool's output as
triage, not as a verdict.

## License

MIT © GLOVIO, LLC
