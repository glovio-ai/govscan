import { describe, it, expect } from 'vitest';
import { parseSitemap } from '../src/sitemap';

describe('parseSitemap', () => {
  it('extracts loc URLs from a urlset', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        <url><loc>https://x.test/</loc></url>
        <url><loc>https://x.test/about</loc></url>
      </urlset>`;
    expect(parseSitemap(xml)).toEqual(['https://x.test/', 'https://x.test/about']);
  });

  it('handles a single-url sitemap (parser returns object, not array)', () => {
    const xml = `<urlset><url><loc>https://x.test/only</loc></url></urlset>`;
    expect(parseSitemap(xml)).toEqual(['https://x.test/only']);
  });

  it('returns [] for non-sitemap or empty input', () => {
    expect(parseSitemap('<html></html>')).toEqual([]);
    expect(parseSitemap('')).toEqual([]);
  });

  it('trims whitespace around loc values', () => {
    const xml = `<urlset><url><loc>  https://x.test/p  </loc></url></urlset>`;
    expect(parseSitemap(xml)).toEqual(['https://x.test/p']);
  });
});
