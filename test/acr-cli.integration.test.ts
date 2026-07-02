import { describe, it, expect, afterAll } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';

const run = promisify(execFile);
const dir = resolve(__dirname, 'tmp-acr');
const reportPath = resolve(dir, 'report.json');

const fixtureReport = {
  generatedAt: '2026-06-13T00:00:00.000Z',
  toolVersions: { scanner: '0.1.0', axeCore: '4.12.1' },
  pages: [],
  summary: { pagesScanned: 1, pagesWithViolations: 1, pagesErrored: 0, totalViolations: 7 },
  byCriterion: [
    { criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', pagesAffected: 1, totalNodes: 7, ruleIds: ['color-contrast'] },
  ],
};

afterAll(() => rm(dir, { recursive: true, force: true }));

describe('CLI --from-report --acr (integration, no browser)', () => {
  it('generates acr.md and acr.html from a saved report', async () => {
    await mkdir(dir, { recursive: true });
    await writeFile(reportPath, JSON.stringify(fixtureReport));
    await run('npx', ['tsx', 'src/cli.ts', '--from-report', reportPath, '--acr', '--out', dir, '--product', 'Example Site'], {
      cwd: resolve(__dirname, '..'),
    });
    const md = await readFile(resolve(dir, 'acr.md'), 'utf8');
    expect(md).toContain('# Accessibility Conformance Report');
    expect(md).toContain('Example Site');
    expect(md).toContain('Does Not Support'); // 1.4.3 had a violation
    const html = await readFile(resolve(dir, 'acr.html'), 'utf8');
    expect(html).toMatch(/^<!doctype html>/i);
  });
});
