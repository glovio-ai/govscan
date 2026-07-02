import type { Acr, AcrEntry } from './acr-types';
import { DISCLAIMER } from './report-html';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CONFORMANCE_CLASS: Record<string, string> = {
  'Supports': 'conf-supports',
  'Partially Supports': 'conf-partial',
  'Does Not Support': 'conf-fails',
  'Not Applicable': 'conf-na',
  'Not Evaluated': 'conf-ne',
};

function entryRow(e: AcrEntry): string {
  const cls = CONFORMANCE_CLASS[e.conformance] ?? '';
  return `<tr>
        <td>${esc(e.criterion)} ${esc(e.name)}</td>
        <td>Level ${esc(e.level)}</td>
        <td class="${esc(cls)}">${esc(e.conformance)}</td>
        <td>${esc(e.remarks)}</td>
      </tr>`;
}

export function renderAcrHtml(acr: Acr): string {
  const { metadata, entries } = acr;
  const rows = entries.map(entryRow).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ACR — ${esc(metadata.productName)}</title>
  <style>
    body { font: 16px/1.5 system-ui, sans-serif; max-width: 70rem; margin: 2rem auto; padding: 0 1rem; color: #1b1b1b; }
    table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
    th, td { border: 1px solid #d6d7d9; padding: .5rem; text-align: left; vertical-align: top; }
    th { background: #f0f0f0; }
    .disclaimer { background: #fef2e4; border-left: 4px solid #e6a200; padding: 1rem; margin: 1rem 0; }
    .conf-supports { color: #1a6b1a; }
    .conf-partial  { color: #7a4e00; }
    .conf-fails    { color: #b00020; font-weight: 600; }
    .conf-na       { color: #555; }
    .conf-ne       { color: #555; font-style: italic; }
  </style>
</head>
<body>
  <h1>Accessibility Conformance Report (ACR)</h1>
  <dl>
    <dt>Product</dt><dd>${esc(metadata.productName)} ${esc(metadata.productVersion)}</dd>
    <dt>Evaluator</dt><dd>${esc(metadata.evaluatorName)}</dd>
    <dt>Evaluation Date</dt><dd>${esc(metadata.evaluationDate)}</dd>
    <dt>Tools</dt><dd>scanner ${esc(metadata.scannerVersion)} + axe-core ${esc(metadata.axeCoreVersion)}</dd>
  </dl>
  <p class="disclaimer">${esc(DISCLAIMER)}</p>
  <h2>Success Criteria Conformance</h2>
  <table>
    <thead>
      <tr>
        <th>Criteria</th>
        <th>Level</th>
        <th>Conformance</th>
        <th>Remarks and Explanations</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;
}
