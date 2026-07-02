import { Command } from 'commander';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { runScan } from './scan';
import { renderHtml } from './report-html';
import { parseSitemap } from './sitemap';
import { AxeEngine } from './axe-engine';
import { buildAcr } from './acr';
import { renderAcrMarkdown } from './acr-markdown';
import { renderAcrHtml } from './acr-html';
import { buildAggregateReport } from './aggregate-report';
import { renderAggregateMarkdown } from './aggregate-report-markdown';
import { renderAggregateHtml } from './aggregate-report-html';
import { runProspectScan } from './prospect-scan';
import { fetchSite } from './fetch-site';
import { renderProspectCsv } from './prospect-csv';
import { renderProspectMarkdown } from './prospect-markdown';
import { findGlovioOpportunities, formatSamDate } from './sam-opportunities';
import { renderOpportunitiesMarkdown } from './opportunities-markdown';
import type { ScanReport, PageResult, Violation } from './types';
import type { ManualEntry, AcrMetadata } from './acr-types';
import type { AggregateOptions } from './aggregate-report-types';

const require = createRequire(import.meta.url);
const scannerVersion: string = require('../package.json').version;
const axeCoreVersion: string = require('axe-core/package.json').version;

async function resolveUrls(opts: { url?: string[]; sitemap?: string }): Promise<string[]> {
  const urls: string[] = [...(opts.url ?? [])];
  if (opts.sitemap) {
    const res = await fetch(opts.sitemap);
    urls.push(...parseSitemap(await res.text()));
  }
  return urls;
}

async function writeAcr(
  report: ScanReport,
  manualEntries: ManualEntry[],
  metadata: AcrMetadata,
  outDir: string,
): Promise<void> {
  const acr = buildAcr(report, manualEntries, metadata);
  await writeFile(resolve(outDir, 'acr.md'), renderAcrMarkdown(acr));
  await writeFile(resolve(outDir, 'acr.html'), renderAcrHtml(acr));
}

async function main(): Promise<void> {
  const program = new Command();
  program
    .name('a11y-scanner')
    .description('Scan pages with axe-core and emit WCAG-mapped JSON + HTML reports.')
    .option('--url <url...>', 'one or more page URLs to scan')
    .option('--sitemap <url>', 'a sitemap.xml URL whose pages will be scanned')
    .option('--fleet <file>', 'newline-delimited file of URLs to scan; produces aggregate report')
    .option('--cohort <label>', 'cohort label for aggregate reports', 'Scanned sites')
    .option('--out <dir>', 'output directory', 'a11y-report')
    .option('--max-violations <n>', 'fail (exit 1) if total failing elements exceed this', '0')
    .option('--acr', 'also emit acr.md + acr.html (Accessibility Conformance Report)')
    .option('--aggregate', 'build an aggregate cohort report from --from-report (no browser scan)')
    .option('--from-report <path>', 'build an ACR from an existing report.json (no browser scan)')
    .option('--manual <path>', 'JSON file: array of ManualEntry for manual evaluation input')
    .option('--product <name>', 'product name for the ACR (default: first --url host or "Scanned site")')
    .option('--evaluator <name>', 'evaluator name for the ACR', 'Glovio, LLC')
    .option('--prospect <file>', 'newline-delimited file of URLs to scan for outreach prospects (internal)')
    .option('--opportunities', 'fetch Glovio-relevant federal solicitations from SAM.gov (internal)')
    .option('--sam-key <key>', 'SAM.gov API key (or set SAM_API_KEY env var)')
    .option('--since <days>', 'opportunities posted within the last N days', '14')
    .parse();

  const opts = program.opts<{
    url?: string[];
    sitemap?: string;
    fleet?: string;
    cohort: string;
    out: string;
    maxViolations: string;
    acr?: boolean;
    aggregate?: boolean;
    fromReport?: string;
    manual?: string;
    product?: string;
    evaluator: string;
    prospect?: string;
    opportunities?: boolean;
    samKey?: string;
    since: string;
  }>();

  // Load manual entries if provided
  let manualEntries: ManualEntry[] = [];
  if (opts.manual) {
    const raw = await readFile(resolve(opts.manual), 'utf8');
    manualEntries = JSON.parse(raw) as ManualEntry[];
  }

  const outDir = resolve(opts.out);
  await mkdir(outDir, { recursive: true });

  // --opportunities path: pull Glovio-relevant federal solicitations from SAM.gov (INTERNAL, no browser)
  if (opts.opportunities) {
    const apiKey = opts.samKey ?? process.env.SAM_API_KEY;
    if (!apiKey) {
      console.error('Set a SAM.gov API key via --sam-key or the SAM_API_KEY env var.');
      console.error('Get a free key at SAM.gov → Account Details → API Key.');
      process.exit(2);
    }

    const sinceDays = Number(opts.since);
    if (Number.isNaN(sinceDays) || sinceDays <= 0) {
      console.error(`--since must be a positive number of days, got "${opts.since}"`);
      process.exit(2);
    }

    const to = new Date();
    const from = new Date(to.getTime() - sinceDays * 24 * 60 * 60 * 1000);

    const matches = await findGlovioOpportunities({
      apiKey,
      postedFrom: formatSamDate(from),
      postedTo: formatSamDate(to),
    });

    await writeFile(resolve(outDir, 'opportunities.json'), JSON.stringify(matches, null, 2));
    await writeFile(resolve(outDir, 'opportunities.md'), renderOpportunitiesMarkdown(matches));

    console.log(
      `SAM.gov scan complete: ${matches.length} relevant opportunit${matches.length === 1 ? 'y' : 'ies'} in the last ${sinceDays} day(s).`,
    );
    if (matches[0]) {
      console.log(`Top match (score ${matches[0].score}): ${matches[0].title}`);
    }
    return;
  }

  // --prospect path: scan a list of URLs and produce a ranked prospect CSV/MD/JSON (INTERNAL)
  if (opts.prospect) {
    const prospectRaw = await readFile(resolve(opts.prospect), 'utf8');
    const prospectUrls = prospectRaw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));

    if (prospectUrls.length === 0) {
      console.error('No URLs found in prospect file.');
      process.exit(2);
    }

    const prospectEngine = new AxeEngine();
    try {
      const scanA11y = async (url: string) => {
        const pageResult: PageResult = await prospectEngine.scan(url, new Date().toISOString());
        const a11yIssues = pageResult.violations.length;
        const a11yElements = pageResult.violations.reduce((sum: number, v: Violation) => sum + v.nodeCount, 0);
        const criteriaSet = new Set<string>();
        for (const v of pageResult.violations) {
          for (const c of v.criteria) {
            criteriaSet.add(c);
          }
        }
        const topCriteria = [...criteriaSet].sort();
        return { a11yIssues, a11yElements, topCriteria, error: pageResult.error };
      };

      const ranked = await runProspectScan(prospectUrls, { scanA11y, fetchSite });

      await writeFile(resolve(outDir, 'prospects.csv'), renderProspectCsv(ranked));
      await writeFile(resolve(outDir, 'prospects.md'), renderProspectMarkdown(ranked));
      await writeFile(resolve(outDir, 'prospects.json'), JSON.stringify(ranked, null, 2));

      const top = ranked.find((r) => !r.error) ?? ranked[0];
      console.log(
        `Prospect scan complete: ${ranked.length} site(s) ranked. Top prospect: ${top?.url ?? 'none'} (priority ${top?.priority ?? 0}).`,
      );
    } finally {
      await prospectEngine.close();
    }

    return;
  }

  // --from-report path: build aggregate or ACR from an existing report.json, no browser
  if (opts.fromReport) {
    const raw = await readFile(resolve(opts.fromReport), 'utf8');
    const report = JSON.parse(raw) as ScanReport;

    if (opts.aggregate) {
      // Build aggregate cohort report (browser-free)
      const aggOpts: AggregateOptions = {
        generatedAt: new Date().toISOString(),
        cohortLabel: opts.cohort,
        toolVersions: {
          scanner: report.toolVersions.scanner,
          axeCore: report.toolVersions.axeCore,
        },
      };
      const aggReport = buildAggregateReport(report.pages, aggOpts);
      await writeFile(resolve(outDir, 'aggregate.md'), renderAggregateMarkdown(aggReport));
      await writeFile(resolve(outDir, 'aggregate.html'), renderAggregateHtml(aggReport));
      console.log(`Aggregate report written to ${outDir}`);
      return;
    }

    const productName =
      opts.product ??
      (() => {
        try {
          return new URL(report.pages[0]?.url ?? '').hostname;
        } catch {
          return 'Scanned site';
        }
      })();

    const metadata: AcrMetadata = {
      productName,
      productVersion: '',
      evaluatorName: opts.evaluator,
      evaluationDate: new Date().toISOString().slice(0, 10),
      scannerVersion: report.toolVersions.scanner,
      axeCoreVersion: report.toolVersions.axeCore,
    };

    await writeAcr(report, manualEntries, metadata, outDir);
    console.log(`ACR written to ${outDir}`);
    return;
  }

  // --fleet path: scan a list of URLs and produce an aggregate report
  if (opts.fleet) {
    const fleetRaw = await readFile(resolve(opts.fleet), 'utf8');
    const fleetUrls = fleetRaw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));

    if (fleetUrls.length === 0) {
      console.error('No URLs found in fleet file.');
      process.exit(2);
    }

    const fleetEngine = new AxeEngine();
    let fleetPages;
    try {
      const fleetReport = await runScan(fleetEngine, fleetUrls, {
        now: () => new Date().toISOString(),
        scannerVersion,
        axeCoreVersion,
      });
      fleetPages = fleetReport.pages;
    } finally {
      await fleetEngine.close();
    }

    const aggOpts: AggregateOptions = {
      generatedAt: new Date().toISOString(),
      cohortLabel: opts.cohort,
      toolVersions: { scanner: scannerVersion, axeCore: axeCoreVersion },
    };
    const aggReport = buildAggregateReport(fleetPages, aggOpts);
    await writeFile(resolve(outDir, 'aggregate.md'), renderAggregateMarkdown(aggReport));
    await writeFile(resolve(outDir, 'aggregate.html'), renderAggregateHtml(aggReport));
    console.log(`Aggregate report written to ${outDir}`);
    return;
  }

  // Normal scan path
  // Fix 1: validate --max-violations early, before spawning Chromium
  const max = Number(opts.maxViolations);
  if (Number.isNaN(max)) {
    console.error(`Error: --max-violations must be a number, got "${opts.maxViolations}"`);
    process.exit(2);
  }

  const urls = await resolveUrls(opts);
  if (urls.length === 0) {
    console.error('No URLs provided. Use --url or --sitemap.');
    process.exit(2);
  }

  // Fix 2: use a flag so engine.close() in finally runs before process.exit
  let failed = false;
  const engine = new AxeEngine();
  try {
    const report = await runScan(engine, urls, {
      now: () => new Date().toISOString(),
      scannerVersion,
      axeCoreVersion,
    });

    await writeFile(resolve(outDir, 'report.json'), JSON.stringify(report, null, 2));
    await writeFile(resolve(outDir, 'report.html'), renderHtml(report));

    console.log(`Pages scanned: ${report.summary.pagesScanned}`);
    console.log(`Pages with violations: ${report.summary.pagesWithViolations}`);
    console.log(`Total failing elements: ${report.summary.totalViolations}`);
    console.log(`Reports written to ${outDir}`);

    if (opts.acr) {
      const productName =
        opts.product ??
        (() => {
          try {
            return new URL(urls[0]).hostname;
          } catch {
            return 'Scanned site';
          }
        })();

      const metadata: AcrMetadata = {
        productName,
        productVersion: '',
        evaluatorName: opts.evaluator,
        evaluationDate: new Date().toISOString().slice(0, 10),
        scannerVersion,
        axeCoreVersion,
      };

      await writeAcr(report, manualEntries, metadata, outDir);
      console.log(`ACR written to ${outDir}`);
    }

    if (report.summary.totalViolations > max) {
      console.error(`FAIL: ${report.summary.totalViolations} > max-violations ${max}`);
      failed = true;
    }
  } finally {
    await engine.close();
  }

  if (failed) process.exit(1);
}

main();
