import type { ProspectRecord } from './prospect-types';
import { fingerprintCms } from './cms-fingerprint';
import { buildProspect, rankProspects } from './prospect';

export interface A11yScanResult {
  a11yIssues: number;
  a11yElements: number;
  topCriteria: string[];
  error?: string;
}

export interface FetchSiteResult {
  html: string;
  headers: Record<string, string>;
  changelogText?: string;
}

export interface ProspectDeps {
  scanA11y: (url: string) => Promise<A11yScanResult>;
  fetchSite: (url: string) => Promise<FetchSiteResult>;
}

/**
 * Orchestrates prospect scanning: for each URL, runs the a11y scan and the
 * CMS fingerprint fetch, then scores and ranks the results.
 *
 * - URLs are deduped (preserving order).
 * - Runs sequentially (politeness).
 * - A fetchSite failure yields CMS "Unknown" but does NOT fail the whole site.
 * - A scanA11y failure yields an error result with priority 0.
 */
export async function runProspectScan(urls: string[], deps: ProspectDeps): Promise<ProspectRecord[]> {
  // Dedupe urls preserving order
  const seen = new Set<string>();
  const dedupedUrls: string[] = [];
  for (const url of urls) {
    if (!seen.has(url)) {
      seen.add(url);
      dedupedUrls.push(url);
    }
  }

  const records: ProspectRecord[] = [];

  for (const url of dedupedUrls) {
    // Run a11y scan (catch -> error result)
    let a11y: A11yScanResult;
    try {
      a11y = await deps.scanA11y(url);
    } catch (err) {
      a11y = {
        a11yIssues: 0,
        a11yElements: 0,
        topCriteria: [],
        error: err instanceof Error ? err.message : String(err),
      };
    }

    // Run CMS fetch (catch -> Unknown cms, no signals)
    let html = '';
    let headers: Record<string, string> = {};
    let changelogText: string | undefined;
    try {
      const fetchResult = await deps.fetchSite(url);
      html = fetchResult.html;
      headers = fetchResult.headers;
      changelogText = fetchResult.changelogText;
    } catch {
      // Swallow fetch failure — cms will be Unknown
    }

    const cms = fingerprintCms(html, headers, changelogText);

    const record = buildProspect({
      url,
      a11yIssues: a11y.a11yIssues,
      a11yElements: a11y.a11yElements,
      topCriteria: a11y.topCriteria,
      cms,
      error: a11y.error,
    });

    records.push(record);
  }

  return rankProspects(records);
}
