import type { AggregateReport } from './aggregate-report-types';
import { DISCLAIMER } from './report-html';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderAggregateHtml(report: AggregateReport): string {
  const {
    cohortLabel,
    generatedAt,
    toolVersions,
    sitesScanned,
    sitesErrored,
    sitesSuccessfullyScanned,
    sitesWithViolations,
    pctSitesWithViolations,
    avgViolationsPerSite,
    byCriterion,
    topRules,
  } = report;

  const criterionRows = byCriterion
    .map(
      (c) => `<tr>
        <td>${esc(c.criterion)}</td>
        <td>${esc(c.name)}</td>
        <td>Level ${esc(c.level)}</td>
        <td>${c.sitesAffected}</td>
        <td>${c.pctSites}%</td>
      </tr>`,
    )
    .join('\n');

  const topRulesList = topRules
    .map((r) => `<li><code>${esc(r.ruleId)}</code>: ${r.sites} site(s)</li>`)
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>State of Accessibility: ${esc(cohortLabel)}</title>
  <style>
    body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; color: #1b1b1b; }
    table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
    th, td { border: 1px solid #d6d7d9; padding: .5rem; text-align: left; }
    th { background: #f0f0f0; }
    .stats { display: flex; gap: 1.5rem; flex-wrap: wrap; margin: 1.5rem 0; }
    .stat-card { border: 1px solid #d6d7d9; border-radius: 6px; padding: 1rem 1.5rem; min-width: 10rem; text-align: center; }
    .stat-card .value { font-size: 2rem; font-weight: bold; color: #0070f3; }
    .stat-card .label { font-size: .85rem; color: #555; }
    .disclaimer { background: #fef2e4; border-left: 4px solid #e6a200; padding: 1rem; }
  </style>
</head>
<body>
  <h1>State of Accessibility: ${esc(cohortLabel)}</h1>
  <p>Generated: ${esc(generatedAt)} · scanner ${esc(toolVersions.scanner)} · axe-core ${esc(toolVersions.axeCore)}</p>

  <div class="stats">
    <div class="stat-card">
      <div class="value">${sitesScanned}</div>
      <div class="label">Sites scanned</div>
    </div>
    <div class="stat-card">
      <div class="value">${sitesSuccessfullyScanned}</div>
      <div class="label">Successfully scanned</div>
    </div>
    <div class="stat-card">
      <div class="value">${sitesErrored}</div>
      <div class="label">Errored</div>
    </div>
    <div class="stat-card">
      <div class="value">${pctSitesWithViolations}%</div>
      <div class="label">Sites with detected WCAG failures</div>
    </div>
    <div class="stat-card">
      <div class="value">${avgViolationsPerSite}</div>
      <div class="label">Avg failing elements per site</div>
    </div>
  </div>

  <p class="disclaimer">${esc(DISCLAIMER)}</p>
  <p><em>Results are aggregate and anonymized. No individual site is identified.</em></p>

  <h2>Most Common Issues</h2>
  <table>
    <thead><tr><th>WCAG SC</th><th>Name</th><th>Level</th><th>Sites affected</th><th>% of sites</th></tr></thead>
    <tbody>${criterionRows || '<tr><td colspan="5">No violations detected.</td></tr>'}</tbody>
  </table>

  <h2>Top Automated Rules</h2>
  <ul>
    ${topRulesList || '<li>No violations detected.</li>'}
  </ul>
</body>
</html>`;
}
