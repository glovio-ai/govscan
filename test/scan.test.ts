import { describe, it, expect } from 'vitest';
import { runScan } from '../src/scan';
import type { Engine, PageResult } from '../src/types';

class FakeEngine implements Engine {
  name = 'fake';
  public scanned: string[] = [];
  async scan(url: string, now: string): Promise<PageResult> {
    this.scanned.push(url);
    return {
      url,
      scannedAt: now,
      violations: url.includes('bad')
        ? [{ ruleId: 'image-alt', impact: 'critical', help: 'h', helpUrl: 'u', criteria: ['1.1.1'], nodeCount: 1 }]
        : [],
    };
  }
  async close(): Promise<void> {}
}

describe('runScan', () => {
  it('scans every url and builds a report with injected timestamps', async () => {
    const engine = new FakeEngine();
    const report = await runScan(engine, ['https://good.test', 'https://bad.test'], {
      now: () => '2026-06-12T00:00:00.000Z',
      scannerVersion: '0.1.0',
      axeCoreVersion: '4.12.1',
    });
    expect(engine.scanned).toEqual(['https://good.test', 'https://bad.test']);
    expect(report.summary.pagesScanned).toBe(2);
    expect(report.summary.pagesWithViolations).toBe(1);
    expect(report.byCriterion[0].criterion).toBe('1.1.1');
    expect(report.generatedAt).toBe('2026-06-12T00:00:00.000Z');
    expect(report.toolVersions).toEqual({ scanner: '0.1.0', axeCore: '4.12.1' });
  });

  it('deduplicates input urls while preserving order', async () => {
    const engine = new FakeEngine();
    await runScan(engine, ['https://a.test', 'https://a.test', 'https://b.test'], {
      now: () => '2026-06-12T00:00:00.000Z',
      scannerVersion: '0.1.0',
      axeCoreVersion: '4.12.1',
    });
    expect(engine.scanned).toEqual(['https://a.test', 'https://b.test']);
  });
});
