import type { PageResult } from './types';
import type { AggregateReport, AggregateOptions, CriterionPrevalence, RulePrevalence } from './aggregate-report-types';
import { criterionMeta, compareCriteria } from './wcag';

export function buildAggregateReport(
  pages: PageResult[],
  opts: AggregateOptions,
): AggregateReport {
  const sitesScanned = pages.length;
  const sitesErrored = pages.filter((p) => !!p.error).length;
  const sitesSuccessfullyScanned = sitesScanned - sitesErrored;

  const okPages = pages.filter((p) => !p.error);
  const ok = okPages.length; // alias for sitesSuccessfullyScanned

  const sitesWithViolations = okPages.filter((p) => p.violations.length > 0).length;
  const pctSitesWithViolations = ok > 0 ? Math.round((sitesWithViolations / ok) * 100) : 0;

  // total failing elements across all ok pages
  const totalFailingElements = okPages.reduce(
    (sum, p) => sum + p.violations.reduce((s, v) => s + v.nodeCount, 0),
    0,
  );
  const avgViolationsPerSite =
    ok > 0 ? Math.round((totalFailingElements / ok) * 10) / 10 : 0;

  // Build byCriterion
  // For each criterion: count distinct ok sites with >=1 violation mapping to it,
  // sum nodeCount, collect distinct ruleIds
  const criterionMap = new Map<
    string,
    { sitesSet: Set<number>; totalNodes: number; ruleIds: Set<string> }
  >();

  okPages.forEach((page, idx) => {
    for (const violation of page.violations) {
      for (const criterion of violation.criteria) {
        if (!criterionMap.has(criterion)) {
          criterionMap.set(criterion, { sitesSet: new Set(), totalNodes: 0, ruleIds: new Set() });
        }
        const entry = criterionMap.get(criterion)!;
        entry.sitesSet.add(idx);
        entry.totalNodes += violation.nodeCount;
        entry.ruleIds.add(violation.ruleId);
      }
    }
  });

  const byCriterion: CriterionPrevalence[] = [...criterionMap.entries()].map(
    ([criterion, { sitesSet, totalNodes, ruleIds }]) => {
      const sitesAffected = sitesSet.size;
      const meta = criterionMeta(criterion);
      return {
        criterion,
        name: meta.name,
        level: meta.level,
        sitesAffected,
        pctSites: ok > 0 ? Math.round((sitesAffected / ok) * 100) : 0,
        totalNodes,
        ruleIds: [...ruleIds].sort(),
      };
    },
  );

  // Sort by sitesAffected desc, then criterion asc (using compareCriteria for numeric sort)
  byCriterion.sort((a, b) => {
    const diff = b.sitesAffected - a.sitesAffected;
    if (diff !== 0) return diff;
    return compareCriteria(a.criterion, b.criterion);
  });

  // Build topRules: count distinct ok sites per ruleId, top 10 by site count desc then ruleId asc
  const ruleMap = new Map<string, Set<number>>();
  okPages.forEach((page, idx) => {
    for (const violation of page.violations) {
      if (!ruleMap.has(violation.ruleId)) {
        ruleMap.set(violation.ruleId, new Set());
      }
      ruleMap.get(violation.ruleId)!.add(idx);
    }
  });

  const topRules: RulePrevalence[] = [...ruleMap.entries()]
    .map(([ruleId, sitesSet]) => ({ ruleId, sites: sitesSet.size }))
    .sort((a, b) => {
      const diff = b.sites - a.sites;
      if (diff !== 0) return diff;
      return a.ruleId.localeCompare(b.ruleId);
    })
    .slice(0, 10);

  return {
    generatedAt: opts.generatedAt,
    cohortLabel: opts.cohortLabel,
    toolVersions: opts.toolVersions,
    sitesScanned,
    sitesErrored,
    sitesSuccessfullyScanned,
    sitesWithViolations,
    pctSitesWithViolations,
    avgViolationsPerSite,
    byCriterion,
    topRules,
  };
}
