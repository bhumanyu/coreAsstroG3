import type { CertificationStatus, InventoryAccounting } from './certificationReport.ts';
import type { CertificationApprovalEvaluation } from './certificationApproval.ts';

/**
 * Shared, policy-driven RG-09/RG-10 gate evaluation.
 *
 * Both the certification report (certify.ts) and the independent verifier
 * (verify-certification.ts) derive gate decisions through this single
 * evaluator so the stored report and the recomputed decision can never
 * diverge silently. Every accepted-policy condition is mapped to explicit
 * certification evidence in `conditions`.
 */
export interface GateEvaluationEvidence {
  /** Number of fixtures in the certified set; 0 triggers the policy's emptyFixtureSet rule. */
  readonly fixtureCount: number;
  readonly coverageComplete: boolean;
  readonly missingCoverage: readonly string[];
  readonly inventory: InventoryAccounting;
  readonly parityStatus: CertificationStatus;
  readonly approval: CertificationApprovalEvaluation;
  /** Independent Swiss Ephemeris / JPL Horizons reference parity evidence exists. */
  readonly externalReferenceParityAvailable: boolean;
}

export interface GateCondition {
  readonly id: string;
  readonly satisfied: boolean;
  readonly evidence: string;
}

export interface GateDecisionResult {
  readonly status: CertificationStatus;
  readonly conditions: readonly GateCondition[];
}

export interface CertificationGateEvaluation {
  readonly rg09: CertificationStatus;
  readonly rg10: CertificationStatus;
  readonly decisions: {
    readonly 'RG-09': GateDecisionResult;
    readonly 'RG-10': GateDecisionResult;
  };
}

/** Inventory is fully accounted when no fixture is missing/unexpected/duplicated/unaccounted. */
export function inventoryIsClean(inventory: InventoryAccounting): boolean {
  return inventory.required
    === inventory.passed + inventory.failed + inventory.incomplete + inventory.blocked + inventory.notRun
    && inventory.unaccounted.length === 0
    && inventory.duplicateIds.length === 0
    && inventory.unexpectedIds.length === 0
    && inventory.missingIds.length === 0;
}

export function evaluateCertificationGates(
  evidence: GateEvaluationEvidence
): CertificationGateEvaluation {
  const inventoryClean = inventoryIsClean(evidence.inventory);

  // RG-09 "Required fixtures" — policy: emptyFixtureSet -> BLOCKED.
  const rg09Conditions: GateCondition[] = [
    {
      id: 'fixture-set-nonempty',
      satisfied: evidence.fixtureCount > 0,
      evidence: `fixtureCount=${evidence.fixtureCount}`
    },
    {
      id: 'coverage-complete',
      satisfied: evidence.coverageComplete && evidence.missingCoverage.length === 0,
      evidence: evidence.missingCoverage.length === 0
        ? 'calculateMissingCalculationCoverage returned no gaps'
        : `missingCoverage=${evidence.missingCoverage.join(',')}`
    },
    {
      id: 'inventory-accounted',
      satisfied: inventoryClean,
      evidence: `required=${evidence.inventory.required} executed=${evidence.inventory.executed} ` +
        `duplicates=${evidence.inventory.duplicateIds.length} unexpected=${evidence.inventory.unexpectedIds.length} ` +
        `missing=${evidence.inventory.missingIds.length} unaccounted=${evidence.inventory.unaccounted.length}`
    },
    {
      id: 'parity-executed',
      satisfied: evidence.parityStatus !== 'NOT_RUN',
      evidence: `parityStatus=${evidence.parityStatus}`
    },
    {
      id: 'owner-approval',
      satisfied: evidence.approval.drec01 === 'APPROVED',
      evidence: `drec01=${evidence.approval.drec01} verdict=${evidence.approval.verdict} ` +
        `deficiencies=${evidence.approval.deficiencies.join(',') || 'none'}`
    }
  ];

  let rg09: CertificationStatus = 'PASS';
  if (evidence.parityStatus === 'FAIL' || evidence.inventory.failed > 0) {
    rg09 = 'FAIL';
  } else {
    // Policy: emptyFixtureSet -> BLOCKED; missing owner approval -> BLOCKED.
    if (evidence.fixtureCount === 0
      || evidence.parityStatus === 'BLOCKED'
      || evidence.approval.drec01 !== 'APPROVED') {
      rg09 = 'BLOCKED';
    }
    if (rg09 === 'PASS'
      && (evidence.parityStatus === 'INCOMPLETE'
        || evidence.parityStatus === 'NOT_RUN'
        || !evidence.coverageComplete
        || evidence.missingCoverage.length > 0
        || !inventoryClean)) {
      rg09 = 'INCOMPLETE';
    }
  }

  // RG-10 "Independent external reference parity" — BLOCKED until separate
  // external-reference evidence requirements are met; never inferred PASS.
  const rg10Conditions: GateCondition[] = [
    {
      id: 'independent-external-reference-parity',
      satisfied: evidence.externalReferenceParityAvailable,
      evidence: evidence.externalReferenceParityAvailable
        ? 'external reference parity evidence present'
        : 'no independent Swiss Ephemeris / JPL Horizons parity evidence; retainedBlockers keeps RG-10 BLOCKED'
    }
  ];
  const rg10: CertificationStatus = evidence.externalReferenceParityAvailable ? 'PASS' : 'BLOCKED';

  return {
    rg09,
    rg10,
    decisions: {
      'RG-09': { status: rg09, conditions: rg09Conditions },
      'RG-10': { status: rg10, conditions: rg10Conditions }
    }
  };
}
