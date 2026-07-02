import { describe, it, expect } from 'vitest';
import { runProspectScan } from '../src/prospect-scan';

describe('runProspectScan', () => {
  it('combines a11y + CMS into ranked prospects and survives a fetch failure', async () => {
    const deps = {
      scanA11y: async (url: string) =>
        url.includes('d7') ? { a11yIssues: 6, a11yElements: 30, topCriteria: ['1.4.3'] }
                           : { a11yIssues: 1, a11yElements: 3, topCriteria: ['1.1.1'] },
      fetchSite: async (url: string) => {
        if (url.includes('d7')) return { html: '<meta name="generator" content="Drupal 7">', headers: {} };
        throw new Error('fetch failed');
      },
    };
    const ranked = await runProspectScan(['https://low.test', 'https://d7.test'], deps);
    expect(ranked[0].url).toBe('https://d7.test');  // higher priority
    expect(ranked[0].isDrupal7).toBe(true);
    expect(ranked[1].cms).toBe('Unknown');          // fetch failed -> Unknown, but still scored
    expect(ranked[1].priority).toBeGreaterThanOrEqual(0);
  });
});
