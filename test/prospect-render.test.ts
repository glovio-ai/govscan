import { describe, it, expect } from 'vitest';
import { renderProspectCsv } from '../src/prospect-csv';
import { renderProspectMarkdown } from '../src/prospect-markdown';
import type { ProspectRecord } from '../src/prospect-types';

const rec: ProspectRecord = {
  url: 'https://d7.test', cms: 'Drupal', cmsVersion: '7.37', isDrupal7: true,
  a11yIssues: 6, a11yElements: 30, topCriteria: ['1.4.3', '2.4.4'],
  priority: 80, priorityReasons: ['30 accessibility issues detected', 'Drupal 7 (end-of-life) — migration opportunity'],
};

describe('renderProspectCsv', () => {
  it('has the header and a data row with the real URL', () => {
    const csv = renderProspectCsv([rec]);
    expect(csv.split('\n')[0]).toBe('URL,CMS,Version,Drupal7,A11y Issues,A11y Elements,Priority,Top Criteria,Reasons');
    expect(csv).toContain('https://d7.test');
    expect(csv).toContain('Drupal');
    expect(csv).toContain('yes');
  });
  it('quotes fields containing commas or quotes (RFC-4180)', () => {
    const csv = renderProspectCsv([{ ...rec, priorityReasons: ['has, comma', 'has "quote"'] }]);
    expect(csv).toContain('"has, comma; has ""quote"""');
  });
});

describe('renderProspectMarkdown', () => {
  it('renders a ranked table including the URL and priority', () => {
    const md = renderProspectMarkdown([rec]);
    expect(md).toContain('# Prospect List');
    expect(md).toContain('https://d7.test');
    expect(md).toContain('80');
  });
});
