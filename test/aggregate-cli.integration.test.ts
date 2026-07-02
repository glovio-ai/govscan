import { describe, it, expect, afterAll } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';

const run = promisify(execFile);
const dir = resolve(__dirname, 'tmp-agg');
const reportPath = resolve(dir, 'multi.json');

const multi = {
  generatedAt: '2026-06-14T00:00:00.000Z',
  toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
  pages: [
    { url: 'https://secret-a.test', scannedAt: '2026-06-14T00:00:00.000Z', violations: [{ ruleId: 'color-contrast', impact: 'serious', help: 'h', helpUrl: 'u', criteria: ['1.4.3'], nodeCount: 5 }] },
    { url: 'https://secret-b.test', scannedAt: '2026-06-14T00:00:00.000Z', violations: [] },
  ],
  summary: { pagesScanned: 2, pagesWithViolations: 1, pagesErrored: 0, totalViolations: 5 },
  byCriterion: [],
};

afterAll(() => rm(dir, { recursive: true, force: true }));

describe('CLI --from-report --aggregate (integration, no browser)', () => {
  it('writes anonymized aggregate.md and aggregate.html from a saved multi-page report', async () => {
    await mkdir(dir, { recursive: true });
    await writeFile(reportPath, JSON.stringify(multi));
    await run('npx', ['tsx', 'src/cli.ts', '--from-report', reportPath, '--aggregate', '--out', dir, '--cohort', 'Test MD cohort'], {
      cwd: resolve(__dirname, '..'),
    });
    const md = await readFile(resolve(dir, 'aggregate.md'), 'utf8');
    expect(md).toContain('State of Accessibility: Test MD cohort');
    expect(md).toContain('1.4.3');
    expect(md).not.toContain('secret-a.test'); // anonymized
    const html = await readFile(resolve(dir, 'aggregate.html'), 'utf8');
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).not.toContain('secret-');
  });
});
