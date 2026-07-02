import { describe, it, expect, afterAll } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFile, rm } from 'node:fs/promises';

const run = promisify(execFile);
const fixture = pathToFileURL(resolve(__dirname, 'fixtures/broken-page.html')).href;
const out = resolve(__dirname, 'tmp-cli');

afterAll(() => rm(out, { recursive: true, force: true }));

describe('CLI (integration)', () => {
  it('writes JSON + HTML and exits non-zero when violations exceed threshold', async () => {
    let exitCode = 0;
    try {
      await run('npx', ['tsx', 'src/cli.ts', '--url', fixture, '--out', out, '--max-violations', '0'], {
        cwd: resolve(__dirname, '..'),
      });
    } catch (e: any) {
      exitCode = e.code;
    }
    expect(exitCode).toBe(1);

    const json = JSON.parse(await readFile(resolve(out, 'report.json'), 'utf8'));
    expect(json.summary.pagesScanned).toBe(1);
    expect(json.summary.totalViolations).toBeGreaterThan(0);

    const html = await readFile(resolve(out, 'report.html'), 'utf8');
    expect(html).toMatch(/^<!doctype html>/i);
  });

  it('exits zero when violations are within threshold', async () => {
    const res = await run(
      'npx',
      ['tsx', 'src/cli.ts', '--url', fixture, '--out', out, '--max-violations', '9999'],
      { cwd: resolve(__dirname, '..') },
    );
    expect(res.stdout).toContain('Pages scanned: 1');
  });

  it('exits 2 when --max-violations is not a number', async () => {
    let exitCode = 0;
    try {
      await run('npx', ['tsx', 'src/cli.ts', '--url', fixture, '--out', out, '--max-violations', 'abc'], { cwd: resolve(__dirname, '..') });
    } catch (e: any) {
      exitCode = e.code;
    }
    expect(exitCode).toBe(2);
  });
});
