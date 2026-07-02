import { describe, it, expect } from 'vitest';
import { renderHtml } from '../src/report-html';
import type { ScanReport } from '../src/types';

const report: ScanReport = {
  generatedAt: '2026-06-12T00:00:00.000Z',
  toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
  pages: [
    {
      url: 'https://a.test',
      scannedAt: '2026-06-12T00:00:00.000Z',
      violations: [
        { ruleId: 'image-alt', impact: 'critical', help: 'Images must have alt text', helpUrl: 'https://h', criteria: ['1.1.1'], nodeCount: 3 },
      ],
    },
  ],
  summary: { pagesScanned: 1, pagesWithViolations: 1, pagesErrored: 0, totalViolations: 3 },
  byCriterion: [
    { criterion: '1.1.1', name: 'Non-text Content', level: 'A', pagesAffected: 1, totalNodes: 3, ruleIds: ['image-alt'] },
  ],
};

describe('renderHtml', () => {
  it('produces a full HTML document', () => {
    const html = renderHtml(report);
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).toContain('<html lang="en">');
  });

  it('includes summary numbers and the tool versions', () => {
    const html = renderHtml(report);
    expect(html).toContain('Pages scanned');
    expect(html).toContain('axe-core 4.12.1');
  });

  it('lists the criterion rollup with SC id, name and level', () => {
    const html = renderHtml(report);
    expect(html).toContain('1.1.1');
    expect(html).toContain('Non-text Content');
    expect(html).toContain('Level A');
  });

  it('escapes HTML in URLs and help text to prevent injection', () => {
    const evil: ScanReport = {
      ...report,
      pages: [{ url: 'https://a.test/<script>', scannedAt: report.generatedAt, violations: [] }],
    };
    const html = renderHtml(evil);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('carries the automated-tooling disclaimer verbatim', () => {
    const html = renderHtml(report);
    expect(html).toContain(
      'Absence of detected errors does not indicate that a page is accessible or conformant',
    );
  });
});
