// Types for the SAM.gov Contract Opportunities feed (federal solicitations).
// Source: SAM.gov "Get Opportunities" Public API v2 (https://open.gsa.gov/api/get-opportunities-public-api/).

/** Subset of a single record from the SAM.gov opportunitiesData array. */
export interface SamOpportunityRaw {
  noticeId: string;
  title: string;
  solicitationNumber?: string | null;
  fullParentPathName?: string | null; // agency hierarchy, e.g. "DEPT OF DEFENSE.DEPT OF THE ARMY..."
  type?: string | null; // notice type, e.g. "Solicitation", "Sources Sought", "Award Notice"
  baseType?: string | null;
  postedDate?: string | null;
  responseDeadLine?: string | null; // note: capital L, as returned by the API
  naicsCode?: string | null;
  naicsCodes?: string[] | null;
  classificationCode?: string | null; // PSC
  active?: string | null; // "Yes" / "No"
  uiLink?: string | null;
}

/** A scored, Glovio-relevant opportunity ready to render into the daily brief. */
export interface OpportunityMatch {
  noticeId: string;
  title: string;
  solicitationNumber: string | null;
  agency: string | null;
  noticeType: string | null;
  postedDate: string | null;
  responseDeadline: string | null;
  naicsCode: string | null;
  link: string | null;
  score: number; // 0-100 relevance to Glovio
  reasons: string[];
  /**
   * Responsibility-gate triage (Track B): can Glovio pursue this without a past-performance wall?
   * PASS = no bid / no PP gate (sources-sought, shapeable); REVIEW = competitive bid, verify no
   * experience minimum before bidding; FAIL = not pursuable.
   */
  ppGate: 'PASS' | 'REVIEW' | 'FAIL';
  ppGateReason: string;
}

export interface OpportunityFilterConfig {
  /** Lowercased keyword -> weight added when found in the title. */
  keywordWeights: Record<string, number>;
  /** NAICS codes we treat as a strong match. */
  naicsCodes: string[];
  /** Weight added when the opportunity's NAICS is one of ours. */
  naicsWeight: number;
  /** Drop matches scoring below this. */
  minScore: number;
}
