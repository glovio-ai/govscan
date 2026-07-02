import { describe, it, expect, afterAll } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';

const run = promisify(execFile);
const dir = resolve(__dirname, 'tmp-prospect');
const urlsFile = resolve(dir, 'urls.txt');
const fixture = pathToFileURL(resolve(__dirname, 'fixtures/broken-page.html')).href;

afterAll(() => rm(dir, { recursive: true, force: true }));

describe('CLI --prospect (integration; browser, graceful CMS-fetch failure on file://)', () => {
  it('writes a ranked prospects.csv including the scanned URL', async () => {
    await mkdir(dir, { recursive: true });
    await writeFile(urlsFile, `# cohort\n${fixture}\n`);
    await run('npx', ['tsx', 'src/cli.ts', '--prospect', urlsFile, '--out', dir], { cwd: resolve(__dirname, '..') });
    const csv = await readFile(resolve(dir, 'prospects.csv'), 'utf8');
    expect(csv.split('\n')[0]).toContain('URL,CMS,Version');
    expect(csv).toContain(fixture);          // internal report: URL IS present
  }, 60000);
});
