import { describe, it, expect } from 'vitest';
import { fingerprintCms } from '../src/cms-fingerprint';

describe('fingerprintCms', () => {
  it('detects Drupal 7 + version from CHANGELOG.txt', () => {
    const r = fingerprintCms('<html></html>', {}, 'Drupal 7.37, 2015-05-07\n\nDrupal 7.36, ...');
    expect(r.cms).toBe('Drupal');
    expect(r.version).toBe('7.37');
    expect(r.isDrupal7).toBe(true);
    expect(r.signals.join(' ')).toMatch(/CHANGELOG/i);
  });

  it('detects Drupal 7 from a generator meta tag', () => {
    const html = '<meta name="Generator" content="Drupal 7 (https://www.drupal.org)">';
    const r = fingerprintCms(html, {});
    expect(r.cms).toBe('Drupal');
    expect(r.isDrupal7).toBe(true);
  });

  it('detects Drupal (unknown version, not 7) from markup paths', () => {
    const r = fingerprintCms('<script src="/sites/all/modules/x.js"></script>', {});
    expect(r.cms).toBe('Drupal');
    expect(r.isDrupal7).toBe(false);
  });

  it('detects WordPress from markup and version from generator', () => {
    const r = fingerprintCms('<meta name="generator" content="WordPress 6.5"><link href="/wp-content/themes/x">', {});
    expect(r.cms).toBe('WordPress');
    expect(r.version).toBe('6.5');
  });

  it('detects Drupal from response headers', () => {
    const r = fingerprintCms('<html></html>', { 'x-drupal-cache': 'HIT' });
    expect(r.cms).toBe('Drupal');
  });

  it('returns Unknown when there are no signals', () => {
    const r = fingerprintCms('<html><body>hi</body></html>', {});
    expect(r.cms).toBe('Unknown');
    expect(r.version).toBeNull();
    expect(r.isDrupal7).toBe(false);
  });
});
