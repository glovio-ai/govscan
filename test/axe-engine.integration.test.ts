import { describe, it, expect, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { AxeEngine } from '../src/axe-engine';

const fileUrl = pathToFileURL(resolve(__dirname, 'fixtures/broken-page.html')).href;
const engine = new AxeEngine();
afterAll(() => engine.close(), 30_000); // browser teardown can exceed the 10s default hook timeout

describe('AxeEngine (integration, launches Chromium)', () => {
  it('detects violations on a known-broken page and maps criteria', async () => {
    const result = await engine.scan(fileUrl, '2026-06-12T00:00:00.000Z');
    expect(result.url).toBe(fileUrl);
    expect(result.error).toBeUndefined();
    expect(result.violations.length).toBeGreaterThan(0);
    const allCriteria = result.violations.flatMap((v) => v.criteria);
    expect(allCriteria).toContain('1.1.1'); // missing image alt
    const imageAlt = result.violations.find((v) => v.ruleId === 'image-alt');
    expect(imageAlt?.nodeCount).toBeGreaterThanOrEqual(1);
  });

  it('returns an error PageResult for an unreachable URL instead of throwing', async () => {
    const result = await engine.scan('http://127.0.0.1:1/nope', '2026-06-12T00:00:00.000Z');
    expect(result.error).toBeTruthy();
    expect(result.violations).toEqual([]);
  });
});
