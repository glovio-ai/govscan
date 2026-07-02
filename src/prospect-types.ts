import type { CmsFingerprint } from './cms-fingerprint';

export interface ProspectInput {
  url: string;
  a11yIssues: number;     // number of distinct violated rules detected
  a11yElements: number;   // total failing elements (sum of nodeCount)
  topCriteria: string[];  // e.g. ['1.4.3', '2.4.4']
  cms: CmsFingerprint;
  error?: string;         // set if the site failed to scan
}

export interface ProspectRecord {
  url: string;
  cms: string;
  cmsVersion: string | null;
  isDrupal7: boolean;
  a11yIssues: number;
  a11yElements: number;
  topCriteria: string[];
  priority: number;        // 0-100
  priorityReasons: string[];
  error?: string;
}
