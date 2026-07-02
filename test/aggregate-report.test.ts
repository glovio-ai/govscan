import { describe, it, expect } from 'vitest';
import { buildAggregateReport } from '../src/aggregate-report';
import type { PageResult } from '../src/types';

const opts = {
  generatedAt: '2026-06-14T00:00:00.000Z',
  cohortLabel: 'Test cohort',
  toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
};

function site(url: string, violations: PageResult['violations'], error?: string): PageResult {
  return { url, scannedAt: opts.generatedAt, violations, error };
}
const v = (ruleId: string, criteria: string[], nodeCount: number) =>
  ({ ruleId, impact: 'serious' as const, help: 'h', helpUrl: 'u', criteria, nodeCount });

describe('buildAggregateReport', () => {
  const pages: PageResult[] = [
    site('https://a.test', [v('color-contrast', ['1.4.3'], 4), v('image-alt', ['1.1.1'], 2)]),
    site('https://b.test', [v('color-contrast', ['1.4.3'], 1)]),
    site('https://c.test', []),
    site('https://d.test', [], 'net::ERR'),
  ];

  it('counts scanned, errored, and successfully-scanned sites', () => {
    const r = buildAggregateReport(pages, opts);
    expect(r.sitesScanned).toBe(4);
    expect(r.sitesErrored).toBe(1);
    expect(r.sitesSuccessfullyScanned).toBe(3);
  });

  it('computes % of successfully-scanned sites with violations', () => {
    const r = buildAggregateReport(pages, opts);
    expect(r.sitesWithViolations).toBe(2);       // a and b
    expect(r.pctSitesWithViolations).toBe(67);   // 2/3 rounded
  });

  it('computes average failing elements per successfully-scanned site', () => {
    const r = buildAggregateReport(pages, opts);
    // total nodes = 4+2+1 = 7 over 3 ok sites = 2.3
    expect(r.avgViolationsPerSite).toBe(2.3);
  });

  it('ranks criteria by site prevalence with correct pct and metadata', () => {
    const r = buildAggregateReport(pages, opts);
    expect(r.byCriterion[0]).toEqual({
      criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA',
      sitesAffected: 2, pctSites: 67, totalNodes: 5, ruleIds: ['color-contrast'],
    });
    const c111 = r.byCriterion.find((c) => c.criterion === '1.1.1')!;
    expect(c111.sitesAffected).toBe(1);
    expect(c111.pctSites).toBe(33);
  });

  it('lists top rules by number of sites', () => {
    const r = buildAggregateReport(pages, opts);
    const cc = r.topRules.find((x) => x.ruleId === 'color-contrast')!;
    expect(cc.sites).toBe(2);
  });

  it('passes through cohort metadata and contains no site URLs (anonymized)', () => {
    const r = buildAggregateReport(pages, opts);
    expect(r.cohortLabel).toBe('Test cohort');
    expect(r.toolVersions).toEqual({ scanner: '0.1.0', axeCore: '4.12.1' });
    expect(JSON.stringify(r)).not.toContain('a.test');
    expect(JSON.stringify(r)).not.toContain('https://');
  });

  it('handles an all-errored cohort without dividing by zero', () => {
    const r = buildAggregateReport([site('https://x', [], 'err')], opts);
    expect(r.sitesSuccessfullyScanned).toBe(0);
    expect(r.pctSitesWithViolations).toBe(0);
    expect(r.avgViolationsPerSite).toBe(0);
    expect(r.byCriterion).toEqual([]);
  });
});
