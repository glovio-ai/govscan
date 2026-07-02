import type {
  SamOpportunityRaw,
  OpportunityMatch,
  OpportunityFilterConfig,
} from './opportunities-types';

const SAM_SEARCH_URL = 'https://api.sam.gov/prod/opportunities/v2/search';

/** NAICS codes Glovio operates under. */
export const GLOVIO_NAICS = ['541511', '541512', '541519', '541430', '541990', '518210'];

/**
 * Title keywords used to query the API directly (catches relevant work that is
 * coded under a NAICS we did not list). Kept short to respect API rate limits.
 */
export const GLOVIO_TITLE_QUERIES = ['accessibility', 'website', 'web design', 'Section 508'];

/** Default scoring config: what makes an opportunity look like Glovio's work. */
export const GLOVIO_FILTER: OpportunityFilterConfig = {
  keywordWeights: {
    accessibility: 30,
    '508': 30,
    'section 508': 30,
    wcag: 30,
    ada: 20,
    website: 30,
    'web site': 30,
    'web design': 30,
    'web development': 30,
    webpage: 25,
    drupal: 30,
    cms: 15,
    'content management': 15,
    redesign: 15,
    modernization: 15,
    digital: 15,
    portal: 15,
    'user experience': 15,
  },
  naicsCodes: GLOVIO_NAICS,
  naicsWeight: 40,
  minScore: 30,
};

/** Notice types we never want (already-awarded or administrative). */
const EXCLUDED_TYPE_PATTERNS = [/award/i, /justification/i, /intent to bundle/i];

/** Format a Date as MM/DD/YYYY, which is what the SAM.gov API requires. */
export function formatSamDate(d: Date): string {
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function naicsOf(raw: SamOpportunityRaw): string | null {
  if (raw.naicsCode) return raw.naicsCode;
  if (raw.naicsCodes && raw.naicsCodes.length > 0) return raw.naicsCodes[0];
  return null;
}

/**
 * Score a title + NAICS against the config. Pure and unit-tested.
 * Returns the 0-100 relevance score and the human-readable reasons.
 */
export function scoreOpportunity(
  title: string,
  naicsCode: string | null,
  config: OpportunityFilterConfig,
): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  const haystack = title.toLowerCase();
  const matchedKeywords: string[] = [];
  for (const [keyword, weight] of Object.entries(config.keywordWeights)) {
    if (haystack.includes(keyword)) {
      score += weight;
      matchedKeywords.push(keyword);
    }
  }
  if (matchedKeywords.length > 0) {
    reasons.push(`title matches: ${matchedKeywords.join(', ')}`);
  }

  if (naicsCode && config.naicsCodes.includes(naicsCode)) {
    score += config.naicsWeight;
    reasons.push(`NAICS ${naicsCode} is in scope`);
  }

  return { score: Math.min(100, score), reasons };
}

function isExcludedType(type: string | null | undefined): boolean {
  if (!type) return false;
  return EXCLUDED_TYPE_PATTERNS.some((re) => re.test(type));
}

/**
 * Responsibility-gate triage (Track B, Goal 2). Glovio has zero past performance and is screened
 * out pre-score on any competitive solicitation carrying an experience minimum, so classify each
 * opportunity by notice type:
 *  - Sources Sought / RFI / Presolicitation / Special Notice -> PASS: pre-RFP, no bid, no PP gate;
 *    warm and shapeable (the safe, high-value targets).
 *  - Solicitation / Combined Synopsis / RFQ / RFP -> REVIEW: a real bid that MAY carry a
 *    past-performance minimum the API does not expose; a human must clear it via
 *    responsibility-gate-checklist.md before bidding. Never auto-PASS.
 *  - anything else -> FAIL.
 * Heuristic on notice type only, NOT a read of the solicitation text. REVIEW means "verify", not "bid".
 * Pure and unit-tested.
 */
export function assessResponsibilityGate(noticeType: string | null | undefined): {
  ppGate: 'PASS' | 'REVIEW' | 'FAIL';
  ppGateReason: string;
} {
  const t = (noticeType ?? '').toLowerCase();
  // Check PASS before REVIEW: "presolicitation" also contains "solicitation".
  if (/sources sought|request for information|\brfi\b|presolicitation|special notice/.test(t)) {
    return {
      ppGate: 'PASS',
      ppGateReason: 'pre-RFP market research: no bid, no past-performance gate; warm and shapeable',
    };
  }
  if (/solicitation|combined synopsis|request for (quote|quotation|proposal)|\brfq\b|\brfp\b/.test(t)) {
    return {
      ppGate: 'REVIEW',
      ppGateReason:
        'competitive solicitation: verify NO past-performance/experience minimum before bidding (responsibility-gate-checklist.md)',
    };
  }
  return {
    ppGate: 'FAIL',
    ppGateReason: `notice type "${noticeType ?? 'unknown'}" is not a pursuable no-PP-gate opportunity`,
  };
}

/**
 * Convert raw API records into scored, filtered, ranked OpportunityMatch[].
 * Drops inactive notices, award/justification notices, and anything below minScore.
 * Pure and unit-tested.
 */
export function rankOpportunities(
  raw: SamOpportunityRaw[],
  config: OpportunityFilterConfig,
): OpportunityMatch[] {
  const matches: OpportunityMatch[] = [];

  for (const r of raw) {
    if (r.active && r.active.toLowerCase() === 'no') continue;
    if (isExcludedType(r.type)) continue;

    const naicsCode = naicsOf(r);
    const { score, reasons } = scoreOpportunity(r.title ?? '', naicsCode, config);
    if (score < config.minScore) continue;

    const gate = assessResponsibilityGate(r.type);
    matches.push({
      noticeId: r.noticeId,
      title: r.title,
      solicitationNumber: r.solicitationNumber ?? null,
      agency: r.fullParentPathName ?? null,
      noticeType: r.type ?? null,
      postedDate: r.postedDate ?? null,
      responseDeadline: r.responseDeadLine ?? null,
      naicsCode,
      link: r.uiLink ?? null,
      score,
      reasons,
      ppGate: gate.ppGate,
      ppGateReason: gate.ppGateReason,
    });
  }

  return matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Sooner deadlines first; nulls (no deadline) last.
    const ad = a.responseDeadline ?? '￿';
    const bd = b.responseDeadline ?? '￿';
    if (ad !== bd) return ad < bd ? -1 : 1;
    return a.title.localeCompare(b.title);
  });
}

export interface FetchOpportunitiesOptions {
  apiKey: string;
  postedFrom: string; // MM/DD/YYYY
  postedTo: string; // MM/DD/YYYY
  naicsCodes?: string[];
  titleQueries?: string[];
  limit?: number; // per request; SAM caps at 1000
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

/**
 * Query SAM.gov once per NAICS code and once per title keyword over the date
 * window, then dedupe by noticeId. One request per term keeps us within the
 * free public key's 10/day budget for a small set of terms.
 */
export async function fetchOpportunities(
  opts: FetchOpportunitiesOptions,
): Promise<SamOpportunityRaw[]> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const baseUrl = opts.baseUrl ?? SAM_SEARCH_URL;
  const limit = opts.limit ?? 100;

  const terms: Array<{ kind: 'ncode' | 'title'; value: string }> = [
    ...(opts.naicsCodes ?? []).map((value) => ({ kind: 'ncode' as const, value })),
    ...(opts.titleQueries ?? []).map((value) => ({ kind: 'title' as const, value })),
  ];

  const byNoticeId = new Map<string, SamOpportunityRaw>();

  for (const term of terms) {
    const params = new URLSearchParams({
      api_key: opts.apiKey,
      postedFrom: opts.postedFrom,
      postedTo: opts.postedTo,
      limit: String(limit),
    });
    params.set(term.kind, term.value);

    const res = await fetchImpl(`${baseUrl}?${params.toString()}`);
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`SAM.gov API ${res.status} for ${term.kind}=${term.value}: ${body.slice(0, 200)}`);
    }
    const json = (await res.json()) as { opportunitiesData?: SamOpportunityRaw[] };
    for (const opp of json.opportunitiesData ?? []) {
      if (opp.noticeId) byNoticeId.set(opp.noticeId, opp);
    }
  }

  return [...byNoticeId.values()];
}

/** Convenience: fetch + rank in one call using Glovio's defaults. */
export async function findGlovioOpportunities(
  opts: Omit<FetchOpportunitiesOptions, 'naicsCodes' | 'titleQueries'> & {
    config?: OpportunityFilterConfig;
  },
): Promise<OpportunityMatch[]> {
  const raw = await fetchOpportunities({
    ...opts,
    naicsCodes: GLOVIO_NAICS,
    titleQueries: GLOVIO_TITLE_QUERIES,
  });
  return rankOpportunities(raw, opts.config ?? GLOVIO_FILTER);
}
