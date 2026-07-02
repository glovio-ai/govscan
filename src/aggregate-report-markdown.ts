import type { AggregateReport } from './aggregate-report-types';
import { DISCLAIMER } from './report-html';

function cell(s: string): string {
  return s.replace(/\|/g, '\\|');
}

export function renderAggregateMarkdown(report: AggregateReport): string {
  const {
    cohortLabel,
    generatedAt,
    toolVersions,
    sitesScanned,
    sitesSuccessfullyScanned,
    sitesErrored,
    sitesWithViolations,
    pctSitesWithViolations,
    avgViolationsPerSite,
    byCriterion,
    topRules,
  } = report;

  const criterionRows = byCriterion
    .map(
      (c) =>
        `| ${cell(c.criterion)} | ${cell(c.name)} | ${cell(c.level)} | ${c.sitesAffected} | ${c.pctSites}% |`,
    )
    .join('\n');

  const topRulesList = topRules
    .map((r) => `- \`${r.ruleId}\`: ${r.sites} site(s)`)
    .join('\n');

  return `# State of Accessibility: ${cohortLabel}

Generated: ${generatedAt} · scanner ${toolVersions.scanner} + axe-core ${toolVersions.axeCore}

## Summary

- Sites scanned: **${sitesScanned}**
- Successfully scanned: **${sitesSuccessfullyScanned}**
- Errored (failed to load): **${sitesErrored}**
- Sites with detected WCAG failures: **${sitesWithViolations}** (${pctSitesWithViolations}% of successfully scanned)
- Average failing elements per site: **${avgViolationsPerSite}**

## Disclaimer

> ${DISCLAIMER}

Results are aggregate and anonymized. No individual site is identified.

## Most Common Issues

| WCAG SC | Name | Level | Sites affected | % of sites |
|---------|------|-------|---------------|------------|
${criterionRows || '| — | — | — | — | — |'}

## Top Automated Rules

${topRulesList || '_No violations detected._'}
`;
}
