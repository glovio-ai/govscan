// Severity as reported by axe-core
export type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

export interface Violation {
  ruleId: string;          // axe rule id, e.g. "image-alt"
  impact: Impact;
  help: string;            // short human description
  helpUrl: string;
  criteria: string[];      // mapped WCAG SC ids, e.g. ["1.1.1"]
  nodeCount: number;       // how many elements failed on the page
}

export interface PageResult {
  url: string;
  scannedAt: string;       // ISO timestamp, injected (never Date.now() in core)
  violations: Violation[];
  error?: string;          // set if the page failed to load/scan
}

export interface CriterionRollup {
  criterion: string;       // "1.1.1"
  name: string;            // "Non-text Content"
  level: 'A' | 'AA';
  pagesAffected: number;
  totalNodes: number;
  ruleIds: string[];
}

export interface ScanReport {
  generatedAt: string;     // ISO timestamp, injected
  toolVersions: { scanner: string; axeCore: string };
  pages: PageResult[];
  summary: {
    pagesScanned: number;
    pagesWithViolations: number;
    pagesErrored: number;
    totalViolations: number;     // sum of nodeCount across all pages
  };
  byCriterion: CriterionRollup[]; // sorted by pagesAffected desc, then criterion asc
}

export interface Engine {
  name: string;            // "axe-core"
  scan(url: string, now: string): Promise<PageResult>;
  close(): Promise<void>;
}
