import { describe, it, expect } from 'vitest';
import { criteriaForAxeTags, criterionMeta } from '../src/wcag';

describe('criteriaForAxeTags', () => {
  it('maps wcag SC tags to dotted criterion ids', () => {
    expect(criteriaForAxeTags(['wcag111', 'cat.text-alternatives'])).toEqual(['1.1.1']);
  });

  it('maps multi-digit criteria like 1.4.3 correctly', () => {
    expect(criteriaForAxeTags(['wcag143'])).toEqual(['1.4.3']);
  });

  it('maps WCAG 2.1 AA criteria like 1.4.10 (reflow)', () => {
    expect(criteriaForAxeTags(['wcag1410'])).toEqual(['1.4.10']);
  });

  it('returns multiple criteria sorted and de-duplicated', () => {
    expect(criteriaForAxeTags(['wcag412', 'wcag111', 'wcag111'])).toEqual(['1.1.1', '4.1.2']);
  });

  it('ignores non-SC tags (levels, categories, best-practice)', () => {
    expect(criteriaForAxeTags(['wcag2a', 'wcag2aa', 'best-practice'])).toEqual([]);
  });

  it('exposes name + level metadata for a known criterion', () => {
    expect(criterionMeta('1.1.1')).toEqual({ name: 'Non-text Content', level: 'A' });
    expect(criterionMeta('1.4.3')).toEqual({ name: 'Contrast (Minimum)', level: 'AA' });
  });

  it('returns a safe fallback for an unknown criterion', () => {
    expect(criterionMeta('9.9.9')).toEqual({ name: 'Unknown criterion', level: 'A' });
  });
});
