import type { ProspectRecord } from './prospect-types';

/** Escape pipe characters in a table cell. */
function cell(s: string): string {
  return s.replace(/\|/g, '\\|');
}

export function renderProspectMarkdown(records: ProspectRecord[]): string {
  const lines: string[] = [];

  lines.push('# Prospect List');
  lines.push('');
  lines.push(`${records.length} prospect${records.length !== 1 ? 's' : ''} found.`);
  lines.push('');

  // Table header
  lines.push('| # | URL | CMS | Priority | A11y elements | Top issues |');
  lines.push('|---|-----|-----|----------|---------------|------------|');

  records.forEach((r, i) => {
    const rank = i + 1;
    const topIssues = r.topCriteria.join(', ');
    lines.push(
      `| ${rank} | ${cell(r.url)} | ${cell(r.cms)} | ${r.priority} | ${r.a11yElements} | ${cell(topIssues)} |`,
    );
  });

  return lines.join('\n');
}
