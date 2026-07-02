import type { Engine, ScanReport, PageResult } from './types';
import { buildReport } from './aggregate';

export interface RunScanOptions {
  now: () => string;          // injected clock (keeps the core deterministic/testable)
  scannerVersion: string;
  axeCoreVersion: string;
}

export async function runScan(
  engine: Engine,
  urls: string[],
  opts: RunScanOptions,
): Promise<ScanReport> {
  const unique = [...new Set(urls)];
  const pages: PageResult[] = [];
  for (const url of unique) {
    pages.push(await engine.scan(url, opts.now()));
  }
  return buildReport(pages, opts.now(), {
    scanner: opts.scannerVersion,
    axeCore: opts.axeCoreVersion,
  });
}
