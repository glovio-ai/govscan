import { describe, it, expect } from 'vitest';
import { renderAggregateHtml } from '../src/aggregate-report-html';
import type { AggregateReport } from '../src/aggregate-report-types';

const report: AggregateReport = {
  generatedAt: '2026-06-14T00:00:00.000Z', cohortLabel: 'MD <test> cohort',
  toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
  sitesScanned: 10, sitesErrored: 1, sitesSuccessfullyScanned: 9,
  sitesWithViolations: 8, pctSitesWithViolations: 89, avgViolationsPerSite: 12.4,
  byCriterion: [{ criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', sitesAffected: 7, pctSites: 78, totalNodes: 40, ruleIds: ['color-contrast'] }],
  topRules: [{ ruleId: 'color-contrast', sites: 7 }],
};

describe('renderAggregateHtml', () => {
  it('is a full HTML doc with the cohort label', () => {
    const html = renderAggregateHtml(report);
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).toContain('<html lang="en">');
  });
  it('escapes HTML in the cohort label', () => {
    const html = renderAggregateHtml(report);
    expect(html).not.toContain('<test>');
    expect(html).toContain('&lt;test&gt;');
  });
  it('carries the disclaimer verbatim and the headline stats', () => {
    const html = renderAggregateHtml(report);
    expect(html).toContain('Absence of detected errors does not indicate that a page is accessible or conformant');
    expect(html).toContain('89');
    expect(html).toContain('1.4.3');
  });
  it('does not leak any site URL', () => {
    expect(renderAggregateHtml(report)).not.toContain('http');
  });
});
