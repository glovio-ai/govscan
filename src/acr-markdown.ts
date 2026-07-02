import type { Acr, AcrEntry } from './acr-types';
import { DISCLAIMER } from './report-html';

/** Escape pipe characters in a table cell so they don't break Markdown table syntax. */
function cell(s: string): string {
  return s.replace(/\|/g, '\\|');
}

function tableRow(e: AcrEntry): string {
  return `| ${cell(e.criterion + ' ' + e.name)} | ${cell(e.conformance)} | ${cell(e.remarks)} |`;
}

const TABLE_HEADER =
  '| Criteria | Conformance Level | Remarks and Explanations |\n' +
  '|----------|-------------------|--------------------------|';

function renderTable(heading: string, entries: AcrEntry[]): string {
  const rows = entries.map(tableRow).join('\n');
  return `## ${heading}\n\n${TABLE_HEADER}\n${rows}`;
}

/** Render an ACR as VPAT-style Markdown. */
export function renderAcrMarkdown(acr: Acr): string {
  const { metadata, entries } = acr;
  const levelA = entries.filter((e) => e.level === 'A');
  const levelAA = entries.filter((e) => e.level === 'AA');

  const metaBlock = [
    `**Product:** ${metadata.productName}`,
    `**Version:** ${metadata.productVersion}`,
    `**Evaluator:** ${metadata.evaluatorName}`,
    `**Evaluation date:** ${metadata.evaluationDate}`,
    `**Tools:** scanner ${metadata.scannerVersion} + axe-core ${metadata.axeCoreVersion}`,
  ].join('\n');

  return [
    '# Accessibility Conformance Report (ACR)',
    '',
    metaBlock,
    '',
    `> ${DISCLAIMER}`,
    '',
    renderTable('Table 1: Success Criteria, Level A', levelA),
    '',
    renderTable('Table 2: Success Criteria, Level AA', levelAA),
    '',
  ].join('\n');
}
