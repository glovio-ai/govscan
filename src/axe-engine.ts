import { chromium, type Browser } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import type { Engine, PageResult, Violation, Impact } from './types';
import { criteriaForAxeTags } from './wcag';

export class AxeEngine implements Engine {
  public readonly name = 'axe-core';
  private browser: Browser | null = null;

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) this.browser = await chromium.launch();
    return this.browser;
  }

  async scan(url: string, now: string): Promise<PageResult> {
    let context;
    try {
      const browser = await this.getBrowser();
      context = await browser.newContext();
      const page = await context.newPage();
      await page.goto(url, { waitUntil: 'load', timeout: 30_000 });

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      const violations: Violation[] = results.violations.map((v) => ({
        ruleId: v.id,
        impact: (v.impact ?? 'moderate') as Impact,
        help: v.help,
        helpUrl: v.helpUrl,
        criteria: criteriaForAxeTags(v.tags),
        nodeCount: v.nodes.length,
      }));

      return { url, scannedAt: now, violations };
    } catch (err) {
      return { url, scannedAt: now, violations: [], error: err instanceof Error ? err.message : String(err) };
    } finally {
      if (context) await context.close();
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
