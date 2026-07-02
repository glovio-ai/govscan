import { XMLParser } from 'fast-xml-parser';

// parseTagValue:false keeps <loc> text as strings (never number-coerced), so a
// numeric-looking URL is not silently dropped by the string guard below.
const parser = new XMLParser({ ignoreAttributes: true, trimValues: true, parseTagValue: false });

export function parseSitemap(xml: string): string[] {
  if (!xml.trim()) return [];
  let doc: unknown;
  try {
    doc = parser.parse(xml);
  } catch {
    return [];
  }
  const urlset = (doc as Record<string, any>)?.urlset;
  if (!urlset?.url) return [];
  const urls = Array.isArray(urlset.url) ? urlset.url : [urlset.url];
  return urls
    .map((u: any) => (typeof u?.loc === 'string' ? u.loc.trim() : ''))
    .filter((loc: string) => loc.length > 0);
}
