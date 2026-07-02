import type { PageResult, ScanReport, CriterionRollup } from './types';
import { criterionMeta, compareCriteria } from './wcag';

export function buildReport(
  pages: PageResult[],
  generatedAt: string,
  toolVersions: { scanner: string; axeCore: string },
): ScanReport {
  const pagesErrored = pages.filter((p) => p.error).length;
  const pagesWithViolations = pages.filter((p) => p.violations.length > 0).length;
  const totalViolations = pages.reduce(
    (sum, p) => sum + p.violations.reduce((s, v) => s + v.nodeCount, 0),
    0,
  );

  // Roll up by criterion.
  type Acc = { pages: Set<string>; totalNodes: number; ruleIds: Set<string> };
  const acc = new Map<string, Acc>();
  for (const page of pages) {
    for (const v of page.violations) {
      for (const criterion of v.criteria) {
        const entry = acc.get(criterion) ?? { pages: new Set(), totalNodes: 0, ruleIds: new Set() };
        entry.pages.add(page.url);
        entry.totalNodes += v.nodeCount;
        entry.ruleIds.add(v.ruleId);
        acc.set(criterion, entry);
      }
    }
  }

  const byCriterion: CriterionRollup[] = [...acc.entries()]
    .map(([criterion, e]) => {
      const meta = criterionMeta(criterion);
      return {
        criterion,
        name: meta.name,
        level: meta.level,
        pagesAffected: e.pages.size,
        totalNodes: e.totalNodes,
        ruleIds: [...e.ruleIds].sort(),
      };
    })
    .sort((a, b) => b.pagesAffected - a.pagesAffected || compareCriteria(a.criterion, b.criterion));

  return {
    generatedAt,
    toolVersions,
    pages,
    summary: {
      pagesScanned: pages.length,
      pagesWithViolations,
      pagesErrored,
      totalViolations,
    },
    byCriterion,
  };
}
