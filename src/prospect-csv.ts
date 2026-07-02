import type { ProspectRecord } from './prospect-types';

/** RFC-4180: wrap field in double quotes if it contains commas, quotes, or newlines. Double any internal quotes. */
export function csvField(s: string): string {
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function renderProspectCsv(records: ProspectRecord[]): string {
  const header = 'URL,CMS,Version,Drupal7,A11y Issues,A11y Elements,Priority,Top Criteria,Reasons';

  const rows = records.map((r) => {
    const topCriteria = r.topCriteria.join('; ');
    const reasons = r.priorityReasons.join('; ');
    const fields = [
      r.url,
      r.cms,
      r.cmsVersion ?? '',
      r.isDrupal7 ? 'yes' : 'no',
      String(r.a11yIssues),
      String(r.a11yElements),
      String(r.priority),
      topCriteria,
      reasons,
    ];
    return fields.map(csvField).join(',');
  });

  return [header, ...rows].join('\n');
}
