import { describe, it, expect } from 'vitest';
import { renderAggregateMarkdown } from '../src/aggregate-report-markdown';
import type { AggregateReport } from '../src/aggregate-report-types';

const report: AggregateReport = {
  generatedAt: '2026-06-14T00:00:00.000Z', cohortLabel: 'Maryland local-gov homepages',
  toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
  sitesScanned: 10, sitesErrored: 1, sitesSuccessfullyScanned: 9,
  sitesWithViolations: 8, pctSitesWithViolations: 89, avgViolationsPerSite: 12.4,
  byCriterion: [
    { criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', sitesAffected: 7, pctSites: 78, totalNodes: 40, ruleIds: ['color-contrast'] },
  ],
  topRules: [{ ruleId: 'color-contrast', sites: 7 }],
};

describe('renderAggregateMarkdown', () => {
  it('has the cohort title and tools', () => {
    const md = renderAggregateMarkdown(report);
    expect(md).toContain('# State of Accessibility: Maryland local-gov homepages');
    expect(md).toContain('axe-core 4.12.1');
  });
  it('shows the headline cohort stats', () => {
    const md = renderAggregateMarkdown(report);
    expect(md).toContain('89'); // pct with violations
    expect(md).toContain('12.4'); // avg per site
  });
  it('carries the disclaimer verbatim', () => {
    expect(renderAggregateMarkdown(report)).toContain('Absence of detected errors does not indicate that a page is accessible or conformant');
  });
  it('lists the most common issues with criterion, level and %', () => {
    const md = renderAggregateMarkdown(report);
    expect(md).toContain('1.4.3');
    expect(md).toContain('Contrast (Minimum)');
    expect(md).toContain('78');
  });
  it('does not leak any site URL', () => {
    expect(renderAggregateMarkdown(report)).not.toContain('http');
  });
  it('escapes pipe characters in criterion names via the cell() helper', () => {
    const reportWithPipe: AggregateReport = {
      ...report,
      byCriterion: [
        { criterion: '1.4.3', name: 'Contrast | Minimum', level: 'AA', sitesAffected: 7, pctSites: 78, totalNodes: 40, ruleIds: ['color-contrast'] },
      ],
    };
    const md = renderAggregateMarkdown(reportWithPipe);
    expect(md).toContain('Contrast \\| Minimum');
    expect(md).not.toMatch(/Contrast \| Minimum(?!\\)/);
  });
});
