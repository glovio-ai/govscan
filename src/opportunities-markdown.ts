import type { OpportunityMatch } from './opportunities-types';

function cell(value: string | null | undefined): string {
  if (!value) return '—';
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ').trim();
}

/** Short agency label: last segment of the SAM full parent path. */
function shortAgency(agency: string | null): string {
  if (!agency) return '—';
  const parts = agency.split('.').map((p) => p.trim()).filter(Boolean);
  return cell(parts[parts.length - 1] ?? agency);
}

function dateOnly(value: string | null): string {
  if (!value) return '—';
  return cell(value.slice(0, 10));
}

/** Render ranked opportunities as a Markdown brief (for /daily and exports). */
export function renderOpportunitiesMarkdown(matches: OpportunityMatch[]): string {
  const lines: string[] = [];
  lines.push('# Federal Opportunities (SAM.gov)');
  lines.push('');
  lines.push(`Matched **${matches.length}** open opportunit${matches.length === 1 ? 'y' : 'ies'} relevant to Glovio.`);
  lines.push('');

  if (matches.length === 0) {
    lines.push('_No matching opportunities in this window._');
    lines.push('');
    return lines.join('\n');
  }

  const pass = matches.filter((m) => m.ppGate === 'PASS').length;
  const review = matches.filter((m) => m.ppGate === 'REVIEW').length;
  lines.push(
    `**Responsibility-gate triage:** ${pass} PASS (shape now — no past-performance gate) · ` +
      `${review} REVIEW (verify no experience minimum before bidding).`,
  );
  lines.push('');
  lines.push('| Gate | Score | Title | Agency | Type | Deadline | NAICS | Link |');
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const m of matches) {
    lines.push(
      `| ${m.ppGate} | ${m.score} | ${cell(m.title)} | ${shortAgency(m.agency)} | ${cell(m.noticeType)} | ${dateOnly(
        m.responseDeadline,
      )} | ${cell(m.naicsCode)} | ${m.link ? `[view](${m.link})` : '—'} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}
