export interface CriterionPrevalence {
  criterion: string;     // "1.4.3"
  name: string;          // "Contrast (Minimum)"
  level: 'A' | 'AA';
  sitesAffected: number; // number of cohort sites with >=1 violation of this criterion
  pctSites: number;      // sitesAffected / sitesSuccessfullyScanned * 100, rounded to integer
  totalNodes: number;    // sum of failing elements for this criterion across the cohort
  ruleIds: string[];     // distinct axe rule ids, sorted
}

export interface RulePrevalence {
  ruleId: string;
  sites: number;         // number of sites where this rule fired
}

export interface AggregateReport {
  generatedAt: string;           // ISO timestamp, injected
  cohortLabel: string;           // e.g. "Maryland local-government homepages"
  toolVersions: { scanner: string; axeCore: string };
  sitesScanned: number;          // total input sites
  sitesErrored: number;          // sites that failed to load/scan
  sitesSuccessfullyScanned: number; // sitesScanned - sitesErrored
  sitesWithViolations: number;   // successfully-scanned sites with >=1 detected violation
  pctSitesWithViolations: number;// of successfully-scanned sites, rounded integer
  avgViolationsPerSite: number;  // total failing elements / successfully-scanned sites, 1 decimal
  byCriterion: CriterionPrevalence[]; // sorted by sitesAffected desc, then criterion asc
  topRules: RulePrevalence[];    // top 10 by site count, desc, then ruleId asc
}

export interface AggregateOptions {
  generatedAt: string;
  cohortLabel: string;
  toolVersions: { scanner: string; axeCore: string };
}
