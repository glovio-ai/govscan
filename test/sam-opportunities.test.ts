import { describe, it, expect } from 'vitest';
import {
  formatSamDate,
  scoreOpportunity,
  rankOpportunities,
  fetchOpportunities,
  assessResponsibilityGate,
  GLOVIO_FILTER,
} from '../src/sam-opportunities';
import { renderOpportunitiesMarkdown } from '../src/opportunities-markdown';
import type { SamOpportunityRaw } from '../src/opportunities-types';

describe('formatSamDate', () => {
  it('formats as MM/DD/YYYY with zero-padding', () => {
    expect(formatSamDate(new Date('2026-01-05T00:00:00Z'))).toBe('01/05/2026');
    expect(formatSamDate(new Date('2026-12-31T00:00:00Z'))).toBe('12/31/2026');
  });
});

describe('scoreOpportunity', () => {
  it('scores a title keyword match with reasons', () => {
    const { score, reasons } = scoreOpportunity('Website Accessibility Remediation', null, GLOVIO_FILTER);
    expect(score).toBeGreaterThanOrEqual(GLOVIO_FILTER.minScore);
    expect(reasons.join(' ')).toMatch(/accessibility/);
  });

  it('adds the NAICS weight when in scope', () => {
    const noNaics = scoreOpportunity('Generic IT support', null, GLOVIO_FILTER).score;
    const withNaics = scoreOpportunity('Generic IT support', '541511', GLOVIO_FILTER).score;
    expect(withNaics - noNaics).toBe(GLOVIO_FILTER.naicsWeight);
  });

  it('caps the score at 100', () => {
    const { score } = scoreOpportunity('Website web design Section 508 accessibility WCAG Drupal', '541511', GLOVIO_FILTER);
    expect(score).toBe(100);
  });

  it('scores an unrelated title at zero', () => {
    const { score } = scoreOpportunity('Bulk road salt delivery', null, GLOVIO_FILTER);
    expect(score).toBe(0);
  });
});

describe('assessResponsibilityGate', () => {
  it('PASSes pre-RFP sources sought / RFI / presolicitation (no past-performance gate)', () => {
    expect(assessResponsibilityGate('Sources Sought').ppGate).toBe('PASS');
    expect(assessResponsibilityGate('Request for Information (RFI)').ppGate).toBe('PASS');
    expect(assessResponsibilityGate('Presolicitation').ppGate).toBe('PASS');
  });
  it('REVIEWs competitive solicitations (verify no experience minimum first)', () => {
    expect(assessResponsibilityGate('Solicitation').ppGate).toBe('REVIEW');
    expect(assessResponsibilityGate('Combined Synopsis/Solicitation').ppGate).toBe('REVIEW');
  });
  it('FAILs award notices and unknown types', () => {
    expect(assessResponsibilityGate('Award Notice').ppGate).toBe('FAIL');
    expect(assessResponsibilityGate(null).ppGate).toBe('FAIL');
  });
});

const make = (over: Partial<SamOpportunityRaw>): SamOpportunityRaw => ({
  noticeId: over.noticeId ?? 'n1',
  title: over.title ?? 'Untitled',
  ...over,
});

describe('rankOpportunities', () => {
  it('keeps relevant active solicitations and drops irrelevant ones', () => {
    const raw = [
      make({ noticeId: 'a', title: 'County Website Redesign and Accessibility', type: 'Solicitation' }),
      make({ noticeId: 'b', title: 'Janitorial Services', type: 'Solicitation' }),
    ];
    const out = rankOpportunities(raw, GLOVIO_FILTER);
    expect(out.map((m) => m.noticeId)).toEqual(['a']);
  });

  it('drops award notices and inactive records', () => {
    const raw = [
      make({ noticeId: 'a', title: 'Website Accessibility Audit', type: 'Award Notice' }),
      make({ noticeId: 'b', title: 'Website Accessibility Audit', type: 'Solicitation', active: 'No' }),
      make({ noticeId: 'c', title: 'Website Accessibility Audit', type: 'Solicitation', active: 'Yes' }),
    ];
    const out = rankOpportunities(raw, GLOVIO_FILTER);
    expect(out.map((m) => m.noticeId)).toEqual(['c']);
  });

  it('sorts by score desc, then sooner deadline first', () => {
    const raw = [
      make({ noticeId: 'low', title: 'Digital portal', type: 'Solicitation', naicsCode: '541511' }),
      make({ noticeId: 'high-late', title: 'Website accessibility Section 508', type: 'Solicitation', responseDeadLine: '2026-09-01' }),
      make({ noticeId: 'high-soon', title: 'Website accessibility Section 508', type: 'Solicitation', responseDeadLine: '2026-07-01' }),
    ];
    const out = rankOpportunities(raw, GLOVIO_FILTER);
    expect(out.map((m) => m.noticeId)).toEqual(['high-soon', 'high-late', 'low']);
  });

  it('tags each kept match with a responsibility-gate verdict', () => {
    const raw = [
      make({ noticeId: 'ss', title: 'Website Accessibility', type: 'Sources Sought' }),
      make({ noticeId: 'sol', title: 'Website Accessibility', type: 'Solicitation' }),
    ];
    const out = rankOpportunities(raw, GLOVIO_FILTER);
    expect(out.find((m) => m.noticeId === 'ss')?.ppGate).toBe('PASS');
    expect(out.find((m) => m.noticeId === 'sol')?.ppGate).toBe('REVIEW');
  });
});

describe('fetchOpportunities', () => {
  it('queries once per term, dedupes by noticeId, and passes the api key', async () => {
    const calls: string[] = [];
    const fakeFetch = (async (url: string) => {
      calls.push(url);
      return {
        ok: true,
        json: async () => ({
          opportunitiesData: [{ noticeId: 'dup', title: 'Website Accessibility' }],
        }),
      };
    }) as unknown as typeof fetch;

    const raw = await fetchOpportunities({
      apiKey: 'KEY123',
      postedFrom: '06/01/2026',
      postedTo: '06/22/2026',
      naicsCodes: ['541511', '541512'],
      titleQueries: ['accessibility'],
      fetchImpl: fakeFetch,
    });

    expect(calls).toHaveLength(3); // 2 NAICS + 1 title
    expect(calls[0]).toContain('api_key=KEY123');
    expect(calls[0]).toContain('ncode=541511');
    expect(calls[2]).toContain('title=accessibility');
    expect(raw).toHaveLength(1); // deduped
  });

  it('throws with status and body on a non-ok response', async () => {
    const fakeFetch = (async () => ({
      ok: false,
      status: 429,
      text: async () => 'rate limit exceeded',
    })) as unknown as typeof fetch;

    await expect(
      fetchOpportunities({
        apiKey: 'K',
        postedFrom: '06/01/2026',
        postedTo: '06/22/2026',
        naicsCodes: ['541511'],
        fetchImpl: fakeFetch,
      }),
    ).rejects.toThrow(/429/);
  });
});

describe('renderOpportunitiesMarkdown', () => {
  it('renders a table with the title and a deadline', () => {
    const md = renderOpportunitiesMarkdown([
      {
        noticeId: 'a',
        title: 'Website Accessibility Audit',
        solicitationNumber: 'SOL-1',
        agency: 'DEPT OF X.SUB AGENCY',
        noticeType: 'Solicitation',
        postedDate: '2026-06-10',
        responseDeadline: '2026-07-15T17:00:00-04:00',
        naicsCode: '541511',
        link: 'https://sam.gov/opp/abc/view',
        score: 90,
        reasons: ['title matches: accessibility, website'],
        ppGate: 'REVIEW',
        ppGateReason: 'competitive solicitation',
      },
    ]);
    expect(md).toContain('# Federal Opportunities (SAM.gov)');
    expect(md).toContain('Website Accessibility Audit');
    expect(md).toContain('2026-07-15');
    expect(md).toContain('SUB AGENCY');
  });

  it('handles the empty case', () => {
    expect(renderOpportunitiesMarkdown([])).toContain('No matching opportunities');
  });
});
