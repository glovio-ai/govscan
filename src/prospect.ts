import type { ProspectInput, ProspectRecord } from './prospect-types';

export function buildProspect(input: ProspectInput): ProspectRecord {
  if (input.error) {
    return {
      url: input.url,
      cms: input.cms.cms,
      cmsVersion: input.cms.version,
      isDrupal7: input.cms.isDrupal7,
      a11yIssues: 0,
      a11yElements: 0,
      topCriteria: input.topCriteria,
      priority: 0,
      priorityReasons: [`Scan failed: ${input.error}`],
      error: input.error,
    };
  }

  const a11yScore = Math.min(input.a11yElements, 50);
  const drupal7Boost = input.cms.isDrupal7 ? 40 : 0;
  const volumeBoost = input.a11yIssues >= 5 ? 10 : 0;
  const priority = Math.min(100, a11yScore + drupal7Boost + volumeBoost);

  const priorityReasons: string[] = [];
  if (input.a11yElements === 0) {
    priorityReasons.push('no automated issues detected');
  } else {
    priorityReasons.push(`${input.a11yElements} accessibility issues detected`);
  }
  if (input.cms.isDrupal7) {
    priorityReasons.push('Drupal 7 (end-of-life) — migration opportunity');
  }
  if (volumeBoost) {
    priorityReasons.push('Many distinct WCAG failures');
  }

  return {
    url: input.url,
    cms: input.cms.cms,
    cmsVersion: input.cms.version,
    isDrupal7: input.cms.isDrupal7,
    a11yIssues: input.a11yIssues,
    a11yElements: input.a11yElements,
    topCriteria: input.topCriteria,
    priority,
    priorityReasons,
  };
}

export function rankProspects(records: ProspectRecord[]): ProspectRecord[] {
  return [...records].sort((a, b) => {
    // Errored sites always last
    const aErrored = Boolean(a.error);
    const bErrored = Boolean(b.error);
    if (aErrored !== bErrored) return aErrored ? 1 : -1;

    // Both errored or both not errored: sort by priority desc
    if (b.priority !== a.priority) return b.priority - a.priority;

    // Then by a11yElements desc
    if (b.a11yElements !== a.a11yElements) return b.a11yElements - a.a11yElements;

    // Then by url asc
    return a.url.localeCompare(b.url);
  });
}
