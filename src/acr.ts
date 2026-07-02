import { allCriteria } from './wcag-criteria';
import type { ScanReport } from './types';
import type { Acr, AcrEntry, AcrMetadata, ManualEntry } from './acr-types';

/**
 * Build an ACR from a ScanReport, optional manual entries, and metadata.
 *
 * Honesty contract:
 *   - Automated evidence can only produce "Does Not Support" (hard failure) or
 *     "Not Evaluated" (no signal). It NEVER asserts "Supports".
 *   - Only manual entries may assert "Supports" or "Partially Supports".
 */
export function buildAcr(
  report: ScanReport,
  manual: ManualEntry[],
  metadata: AcrMetadata,
): Acr {
  const manualMap = new Map<string, ManualEntry>(
    manual.map((m) => [m.criterion, m]),
  );

  const violationMap = new Map(
    report.byCriterion.map((r) => [r.criterion, r]),
  );

  const entries: AcrEntry[] = allCriteria().map((criterion) => {
    const violation = violationMap.get(criterion.num);
    const manualEntry = manualMap.get(criterion.num);

    if (violation) {
      // Automated evidence: criterion fails. Conformance is always "Does Not Support".
      const automatedRemark =
        `Automated scan detected ${violation.totalNodes} failing element(s) across ` +
        `${violation.pagesAffected} page(s) [axe rules: ${violation.ruleIds.join(', ')}].`;

      const remarks = manualEntry
        ? `${automatedRemark} ${manualEntry.remarks}`
        : automatedRemark;

      return {
        criterion: criterion.num,
        name: criterion.name,
        level: criterion.level,
        conformance: 'Does Not Support',
        remarks,
      };
    }

    if (manualEntry) {
      return {
        criterion: criterion.num,
        name: criterion.name,
        level: criterion.level,
        conformance: manualEntry.conformance,
        remarks: manualEntry.remarks,
      };
    }

    // No automated signal, no manual evaluation.
    return {
      criterion: criterion.num,
      name: criterion.name,
      level: criterion.level,
      conformance: 'Not Evaluated',
      remarks: 'Not assessed by automated scanning; requires manual evaluation.',
    };
  });

  return { metadata, entries };
}
