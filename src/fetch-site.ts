export interface FetchSiteResult {
  html: string;
  headers: Record<string, string>;
  changelogText?: string;
}

/**
 * Fetches a site's homepage HTML and headers, plus a best-effort CHANGELOG.txt
 * for Drupal version fingerprinting.
 *
 * Throws on network failure for the homepage (caller handles).
 * CHANGELOG.txt failure is always swallowed (returns undefined).
 */
export async function fetchSite(url: string): Promise<FetchSiteResult> {
  const signal = AbortSignal.timeout(15000);

  const res = await fetch(url, { signal });
  const html = await res.text();

  // Collect response headers into a lowercased Record
  const headers: Record<string, string> = {};
  res.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  // Best-effort CHANGELOG.txt fetch
  let changelogText: string | undefined;
  try {
    const baseUrl = url.replace(/\/$/, '');
    const changelogSignal = AbortSignal.timeout(15000);
    const changelogRes = await fetch(`${baseUrl}/CHANGELOG.txt`, { signal: changelogSignal });
    if (changelogRes.ok) {
      const text = await changelogRes.text();
      // Only include if it looks like a Drupal changelog (first non-empty line starts with "Drupal ")
      const firstLine = text.split('\n').find((l) => l.trim().length > 0) ?? '';
      if (/^Drupal\s/i.test(firstLine)) {
        changelogText = text.slice(0, 2000);
      }
    }
  } catch {
    // Swallow changelog fetch errors
  }

  return { html, headers, changelogText };
}
