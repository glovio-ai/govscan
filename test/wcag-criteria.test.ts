import { describe, it, expect } from 'vitest';
import { allCriteria } from '../src/wcag-criteria';

describe('allCriteria', () => {
  it('returns all 50 WCAG 2.1 A & AA criteria (30 A + 20 AA)', () => {
    const all = allCriteria();
    expect(all).toHaveLength(50);
    expect(all.filter((c) => c.level === 'A')).toHaveLength(30);
    expect(all.filter((c) => c.level === 'AA')).toHaveLength(20);
  });

  it('has no duplicate criterion numbers', () => {
    const nums = allCriteria().map((c) => c.num);
    expect(new Set(nums).size).toBe(nums.length);
  });

  it('orders all Level A before all Level AA, numeric within each level', () => {
    const all = allCriteria();
    const firstAA = all.findIndex((c) => c.level === 'AA');
    expect(all.slice(0, firstAA).every((c) => c.level === 'A')).toBe(true);
    expect(all.slice(firstAA).every((c) => c.level === 'AA')).toBe(true);
    // numeric ordering check: 1.4.10 must come AFTER 1.4.9-range and before 1.4.11 within AA
    const aa = all.slice(firstAA).map((c) => c.num);
    expect(aa.indexOf('1.4.4')).toBeLessThan(aa.indexOf('1.4.10'));
    expect(aa.indexOf('1.4.10')).toBeLessThan(aa.indexOf('1.4.11'));
  });

  it('includes key criteria with correct names and levels', () => {
    const all = allCriteria();
    const find = (n: string) => all.find((c) => c.num === n);
    expect(find('1.1.1')).toEqual({ num: '1.1.1', name: 'Non-text Content', level: 'A' });
    expect(find('1.4.3')).toEqual({ num: '1.4.3', name: 'Contrast (Minimum)', level: 'AA' });
    expect(find('2.4.7')).toEqual({ num: '2.4.7', name: 'Focus Visible', level: 'AA' });
    expect(find('4.1.2')).toEqual({ num: '4.1.2', name: 'Name, Role, Value', level: 'A' });
  });
});
