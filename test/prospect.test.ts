import { describe, it, expect } from 'vitest';
import { buildProspect, rankProspects } from '../src/prospect';
import type { ProspectInput } from '../src/prospect-types';

const cms = (over = {}) => ({ cms: 'Unknown', version: null, isDrupal7: false, signals: [], ...over });
const input = (over: Partial<ProspectInput> = {}): ProspectInput => ({
  url: 'https://x.test', a11yIssues: 0, a11yElements: 0, topCriteria: [], cms: cms(), ...over,
});

describe('buildProspect', () => {
  it('scores a Drupal 7 site with many issues highly', () => {
    const r = buildProspect(input({ url: 'https://d7.test', a11yIssues: 6, a11yElements: 30, cms: cms({ cms: 'Drupal', version: '7.37', isDrupal7: true }) }));
    expect(r.priority).toBe(80); // min(30,50)=30 + 40 + 10
    expect(r.isDrupal7).toBe(true);
    expect(r.priorityReasons.join(' ')).toMatch(/end-of-life/i);
  });
  it('caps the accessibility contribution at 50', () => {
    const r = buildProspect(input({ a11yElements: 999, a11yIssues: 1 }));
    expect(r.priority).toBe(50);
  });
  it('gives an errored site priority 0 with a reason', () => {
    const r = buildProspect(input({ error: 'net::ERR' }));
    expect(r.priority).toBe(0);
    expect(r.priorityReasons.join(' ')).toMatch(/failed/i);
  });
});

describe('rankProspects', () => {
  it('orders by priority desc and puts errored sites last', () => {
    const a = buildProspect(input({ url: 'https://a.test', a11yElements: 10 }));      // 10
    const b = buildProspect(input({ url: 'https://b.test', a11yElements: 40, a11yIssues: 6, cms: cms({ isDrupal7: true }) })); // 90
    const e = buildProspect(input({ url: 'https://e.test', error: 'x' }));            // 0, errored
    const ranked = rankProspects([a, b, e]);
    expect(ranked.map((r) => r.url)).toEqual(['https://b.test', 'https://a.test', 'https://e.test']);
  });
});
