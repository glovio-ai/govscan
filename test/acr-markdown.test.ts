import { describe, it, expect } from 'vitest';
import { renderAcrMarkdown } from '../src/acr-markdown';
import type { Acr } from '../src/acr-types';

const acr: Acr = {
  metadata: { productName: 'Example Site', productVersion: '1.0', evaluatorName: 'Glovio', evaluationDate: '2026-06-13', scannerVersion: '0.1.0', axeCoreVersion: '4.12.1' },
  entries: [
    { criterion: '1.1.1', name: 'Non-text Content', level: 'A', conformance: 'Does Not Support', remarks: 'Missing alt text | on 3 images' },
    { criterion: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', conformance: 'Not Evaluated', remarks: 'Requires manual review' },
  ],
};

describe('renderAcrMarkdown', () => {
  it('has the ACR title and metadata', () => {
    const md = renderAcrMarkdown(acr);
    expect(md).toContain('# Accessibility Conformance Report');
    expect(md).toContain('Example Site');
    expect(md).toContain('axe-core 4.12.1');
  });
  it('carries the automated-tooling disclaimer verbatim', () => {
    expect(renderAcrMarkdown(acr)).toContain('Absence of detected errors does not indicate that a page is accessible or conformant');
  });
  it('renders a Level A and a Level AA table with the criteria', () => {
    const md = renderAcrMarkdown(acr);
    expect(md).toContain('Level A');
    expect(md).toContain('Level AA');
    expect(md).toContain('1.1.1 Non-text Content');
    expect(md).toContain('Does Not Support');
  });
  it('escapes pipe characters in remarks so the table is not broken', () => {
    const md = renderAcrMarkdown(acr);
    expect(md).toContain('Missing alt text \\| on 3 images');
  });
});
