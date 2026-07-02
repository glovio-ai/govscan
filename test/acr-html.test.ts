import { describe, it, expect } from 'vitest';
import { renderAcrHtml } from '../src/acr-html';
import type { Acr } from '../src/acr-types';

const acr: Acr = {
  metadata: { productName: 'Example Site', productVersion: '1.0', evaluatorName: 'Glovio', evaluationDate: '2026-06-13', scannerVersion: '0.1.0', axeCoreVersion: '4.12.1' },
  entries: [{ criterion: '1.1.1', name: 'Non-text Content', level: 'A', conformance: 'Does Not Support', remarks: 'evil <script>alert(1)</script>' }],
};

describe('renderAcrHtml', () => {
  it('is a full HTML document with the ACR title and metadata', () => {
    const html = renderAcrHtml(acr);
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('Example Site');
  });
  it('carries the disclaimer verbatim', () => {
    expect(renderAcrHtml(acr)).toContain('Absence of detected errors does not indicate that a page is accessible or conformant');
  });
  it('escapes HTML in remarks to prevent injection', () => {
    const html = renderAcrHtml(acr);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });
  it('shows the criterion and its conformance level', () => {
    const html = renderAcrHtml(acr);
    expect(html).toContain('1.1.1');
    expect(html).toContain('Does Not Support');
  });
});
