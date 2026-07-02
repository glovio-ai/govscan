import type { ScanReport } from './types';

// The disclaimer is required on every published artifact (see credibility-projects.md,
// "two-track publishing"). Keep this string verbatim.
export const DISCLAIMER =
  'Automated tools detect only a subset of WCAG success criteria. ' +
  'Absence of detected errors does not indicate that a page is accessible or conformant. ' +
  'A complete conformance determination requires manual and assistive-technology testing.';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderHtml(report: ScanReport): string {
  const { summary, toolVersions, byCriterion, pages } = report;

  const criterionRows = byCriterion
    .map(
      (c) => `<tr>
        <td>${esc(c.criterion)}</td>
        <td>${esc(c.name)}</td>
        <td>Level ${esc(c.level)}</td>
        <td>${c.pagesAffected}</td>
        <td>${c.totalNodes}</td>
        <td>${esc(c.ruleIds.join(', '))}</td>
      </tr>`,
    )
    .join('\n');

  const pageRows = pages
    .map((p) => {
      const status = p.error ? `Error: ${esc(p.error)}` : `${p.violations.length} rule(s) failed`;
      return `<tr><td><a href="${esc(p.url)}">${esc(p.url)}</a></td><td>${status}</td></tr>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Accessibility scan report</title>
  <style>
    body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; color: #1b1b1b; }
    table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
    th, td { border: 1px solid #d6d7d9; padding: .5rem; text-align: left; }
    th { background: #f0f0f0; }
    .summary li { margin: .25rem 0; }
    .disclaimer { background: #fef2e4; border-left: 4px solid #e6a200; padding: 1rem; }
  </style>
</head>
<body>
  <h1>Accessibility scan report</h1>
  <p>Generated ${esc(report.generatedAt)} · scanner ${esc(toolVersions.scanner)} · axe-core ${esc(toolVersions.axeCore)}</p>
  <ul class="summary">
    <li>Pages scanned: <strong>${summary.pagesScanned}</strong></li>
    <li>Pages with detected violations: <strong>${summary.pagesWithViolations}</strong></li>
    <li>Pages that errored: <strong>${summary.pagesErrored}</strong></li>
    <li>Total failing elements: <strong>${summary.totalViolations}</strong></li>
  </ul>
  <h2>Findings by WCAG success criterion</h2>
  <table>
    <thead><tr><th>SC</th><th>Name</th><th>Level</th><th>Pages</th><th>Elements</th><th>axe rules</th></tr></thead>
    <tbody>${criterionRows || '<tr><td colspan="6">No violations detected.</td></tr>'}</tbody>
  </table>
  <h2>Pages</h2>
  <table>
    <thead><tr><th>URL</th><th>Result</th></tr></thead>
    <tbody>${pageRows}</tbody>
  </table>
  <p class="disclaimer">${esc(DISCLAIMER)}</p>
</body>
</html>`;
}
