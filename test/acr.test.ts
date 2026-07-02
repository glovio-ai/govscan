import { describe, it, expect } from 'vitest';
import { buildAcr } from '../src/acr';
import type { ScanReport } from '../src/types';
import type { ManualEntry, AcrMetadata } from '../src/acr-types';

const META: AcrMetadata = {
  productName: 'Example Site', productVersion: '1.0', evaluatorName: 'Glovio',
  evaluationDate: '2026-06-13', scannerVersion: '0.1.0', axeCoreVersion: '4.12.1',
};

function reportWith(byCriterion: ScanReport['byCriterion']): ScanReport {
  return {
    generatedAt: '2026-06-13T00:00:00.000Z',
    toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
    pages: [],
    summary: { pagesScanned: 1, pagesWithViolations: 1, pagesErrored: 0, totalViolations: 0 },
    byCriterion,
  };
}

describe('buildAcr', () => {
  it('covers every WCAG 2.1 A/AA criterion (50 entries) and passes metadata through', () => {
    const acr = buildAcr(reportWith([]), [], META);
    expect(acr.entries).toHaveLength(50);
    expect(acr.metadata).toEqual(META);
  });

  it('marks an automated violation as Does Not Support with axe evidence in remarks', () => {
    const acr = buildAcr(
      reportWith([{ criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', pagesAffected: 2, totalNodes: 7, ruleIds: ['color-contrast'] }]),
      [], META,
    );
    const e = acr.entries.find((x) => x.criterion === '1.4.3')!;
    expect(e.conformance).toBe('Does Not Support');
    expect(e.remarks).toContain('7');
    expect(e.remarks).toContain('color-contrast');
  });

  it('uses a manual entry when there is no automated violation', () => {
    const manual: ManualEntry[] = [{ criterion: '2.1.1', conformance: 'Supports', remarks: 'Verified via keyboard testing.' }];
    const acr = buildAcr(reportWith([]), manual, META);
    const e = acr.entries.find((x) => x.criterion === '2.1.1')!;
    expect(e.conformance).toBe('Supports');
    expect(e.remarks).toBe('Verified via keyboard testing.');
  });

  it('defaults un-assessed criteria to Not Evaluated', () => {
    const acr = buildAcr(reportWith([]), [], META);
    const e = acr.entries.find((x) => x.criterion === '3.3.4')!;
    expect(e.conformance).toBe('Not Evaluated');
    expect(e.remarks).toMatch(/manual evaluation/i);
  });

  it('never marks a criterion Supports from automation alone', () => {
    const acr = buildAcr(reportWith([]), [], META);
    expect(acr.entries.some((e) => e.conformance === 'Supports')).toBe(false);
  });

  it('appends manual remarks to an automated Does Not Support', () => {
    const acr = buildAcr(
      reportWith([{ criterion: '1.1.1', name: 'Non-text Content', level: 'A', pagesAffected: 1, totalNodes: 3, ruleIds: ['image-alt'] }]),
      [{ criterion: '1.1.1', conformance: 'Partially Supports', remarks: 'Some images have alt text.' }],
      META,
    );
    const e = acr.entries.find((x) => x.criterion === '1.1.1')!;
    expect(e.conformance).toBe('Does Not Support');
    expect(e.remarks).toContain('image-alt');
    expect(e.remarks).toContain('Some images have alt text.');
  });
});
