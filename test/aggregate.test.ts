import { describe, it, expect } from 'vitest';
import { buildReport } from '../src/aggregate';
import type { PageResult } from '../src/types';

const at = '2026-06-12T00:00:00.000Z';

function page(url: string, violations: PageResult['violations'], error?: string): PageResult {
  return { url, scannedAt: at, violations, error };
}

describe('buildReport', () => {
  it('summarizes pages, violations, and errors', () => {
    const pages: PageResult[] = [
      page('https://a.test', [
        { ruleId: 'image-alt', impact: 'critical', help: 'Images need alt', helpUrl: 'u', criteria: ['1.1.1'], nodeCount: 3 },
      ]),
      page('https://b.test', []),
      page('https://c.test', [], 'net::ERR_NAME_NOT_RESOLVED'),
    ];
    const report = buildReport(pages, at, { scanner: '0.1.0', axeCore: '4.12.1' });
    expect(report.summary).toEqual({
      pagesScanned: 3,
      pagesWithViolations: 1,
      pagesErrored: 1,
      totalViolations: 3,
    });
    expect(report.generatedAt).toBe(at);
    expect(report.toolVersions).toEqual({ scanner: '0.1.0', axeCore: '4.12.1' });
  });

  it('rolls up by criterion across pages, sorted by pagesAffected desc', () => {
    const pages: PageResult[] = [
      page('https://a.test', [
        { ruleId: 'image-alt', impact: 'critical', help: 'h', helpUrl: 'u', criteria: ['1.1.1'], nodeCount: 2 },
        { ruleId: 'color-contrast', impact: 'serious', help: 'h', helpUrl: 'u', criteria: ['1.4.3'], nodeCount: 5 },
      ]),
      page('https://b.test', [
        { ruleId: 'image-alt', impact: 'critical', help: 'h', helpUrl: 'u', criteria: ['1.1.1'], nodeCount: 1 },
      ]),
    ];
    const report = buildReport(pages, at, { scanner: '0.1.0', axeCore: '4.12.1' });
    expect(report.byCriterion).toEqual([
      { criterion: '1.1.1', name: 'Non-text Content', level: 'A', pagesAffected: 2, totalNodes: 3, ruleIds: ['image-alt'] },
      { criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', pagesAffected: 1, totalNodes: 5, ruleIds: ['color-contrast'] },
    ]);
  });

  it('counts a page once per criterion even if multiple rules map to it', () => {
    const pages: PageResult[] = [
      page('https://a.test', [
        { ruleId: 'r1', impact: 'serious', help: 'h', helpUrl: 'u', criteria: ['4.1.2'], nodeCount: 1 },
        { ruleId: 'r2', impact: 'moderate', help: 'h', helpUrl: 'u', criteria: ['4.1.2'], nodeCount: 1 },
      ]),
    ];
    const report = buildReport(pages, at, { scanner: '0.1.0', axeCore: '4.12.1' });
    expect(report.byCriterion[0].pagesAffected).toBe(1);
    expect(report.byCriterion[0].totalNodes).toBe(2);
    expect(report.byCriterion[0].ruleIds).toEqual(['r1', 'r2']);
  });
});
