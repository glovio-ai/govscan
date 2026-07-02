// Conformance levels per the VPAT 2.5Rev / ITI model, plus an explicit
// "Not Evaluated" for criteria automation cannot assess.
export type Conformance =
  | 'Supports'
  | 'Partially Supports'
  | 'Does Not Support'
  | 'Not Applicable'
  | 'Not Evaluated';

export interface AcrMetadata {
  productName: string;
  productVersion: string;
  evaluatorName: string;
  evaluationDate: string;   // ISO date string, injected
  scannerVersion: string;
  axeCoreVersion: string;
}

export interface AcrEntry {
  criterion: string;        // e.g. "1.1.1"
  name: string;             // e.g. "Non-text Content"
  level: 'A' | 'AA';
  conformance: Conformance;
  remarks: string;
}

export interface Acr {
  metadata: AcrMetadata;
  entries: AcrEntry[];      // ordered: all Level A (sorted), then all Level AA (sorted)
}

// Auditor-provided manual evaluation for a single criterion.
export interface ManualEntry {
  criterion: string;
  conformance: Conformance;
  remarks: string;
}
