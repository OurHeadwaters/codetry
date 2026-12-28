# Aquifer Energy Source — Operational Specification

*Supporting specification. September 4, 2026.*

## Purpose

Translate the canonical doctrine in `docs/aquifer-energy-source.md` into testable runtime objects and decisions. This document defines interfaces, not a claim that the complete runtime is already deployed.

## Core invariant

For every inquiry, use the least expensive authorized operation that can produce a valid outcome while preserving source, uncertainty, consent, and contestability.

## Well Registry

The Well Registry prevents accidental duplicate work while allowing named independent assay.

```ts
type WellRegistration = {
  wellId: string;
  holderId: string;
  sourceSetFingerprint: string;
  sourceVersions: string[];
  purpose: string;
  authorizedLayer: "surface" | "unconfined" | "aquitard" | "confined" | "frontier";
  status: "active" | "paused" | "completed" | "capped";
  independentAssayPurpose?: string;
  reuseEligibility: "private" | "purpose-bound" | "shared";
  startedAt: string;
  expectedCompletionAt?: string;
  expiresAt: string;
};
```

The fingerprint must identify the governed source set without exposing protected source contents.

## Licence Object

```ts
type ComputeLicence = {
  licenceId: string;
  holderId: string;
  purpose: string;
  permittedLayers: WellRegistration["authorizedLayer"][];
  sourceUnit: string;
  permittedOperations: Array<
    "lookup" | "retrieve" | "translate" | "classify" | "summarize" | "synthesize"
  >;
  inputTokenCeiling?: number;
  outputTokenCeiling?: number;
  modelTierCeiling: "none" | "deterministic" | "small" | "medium" | "frontier";
  requestRateCeiling?: number;
  priority: "ordinary" | "review" | "safety";
  issuedAt: string;
  expiresAt: string;
  revokedAt?: string;
  crossingConditions: string[];
};
```

The licence authorizes possible work. It does not prove that work occurred.

## Monitoring Well

```ts
type ComputeObservation = {
  observationId: string;
  wellId: string;
  licenceId: string;
  observedAt: string;
  operation: string;
  modelProvider?: string;
  modelName?: string;
  modelTier: ComputeLicence["modelTierCeiling"];
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  retryCount: number;
  clarificationTurns: number;
  reuseHit: boolean;
  unresolvedBefore: number;
  unresolvedAfter: number;
  humanReviewMinutes: number;
  correctionCount: number;
  assayBacklog: number;
  estimatedWattHours?: number;
  meteredWattHours?: number;
  validOutcome: boolean;
  assayableContributionIds: string[];
};
```

## Allocation sequence

```text
name purpose
→ validate licence and no-flow boundaries
→ fingerprint source set
→ check valid receipts
→ check active wells
→ reuse when scope and version match
→ deterministic lookup and policy
→ bounded retrieval
→ small-model transformation if licensed
→ medium or frontier synthesis only when lower layers fail
→ human assay for meaning-bearing or consequential crossing
→ write receipt and monitoring observation
→ return only selected contribution to the shared path
```

## Escalation test

An operation may move one tier deeper only when all are true:

1. the present tier cannot satisfy the named purpose;
2. source coverage is sufficient to support the deeper operation;
3. the licence permits the deeper layer and model tier;
4. no valid receipt already covers the purpose;
5. no duplicate well is active, unless independent assay is named;
6. human assay capacity is available;
7. expected information gain exceeds compute and correction cost.

## Information-gain proxy

Until a validated metric exists, use a conservative operational proxy:

```text
gain =
  resolved_claims
  + corrected_claims
  + verified_sources_added
  + reusable_methods_added
```

Do not count output length, confidence, engagement, or unsupported novelty.

## Receipt replay

A prior result may be reused only when:

- purpose is compatible;
- all relied-on source versions still match;
- consent is current;
- no revocation applies;
- the interpretation method remains identified;
- the result is not contested beyond its recorded status;
- the new holder is authorized for the relevant layer.

Otherwise, return to the nearest safe layer rather than silently regenerating.

## Procedural-family admission

A candidate procedural prior is a de-instantiated method proposed for the confined layer, not a prior answer. It must exclude task identifiers, instance facts, private traces, personal history, personal interpretation, and prior conclusions. A new task supplies its own licensed inputs and regenerates its own detail.

Execution showing non-degradation is necessary but insufficient. Before the candidate can recharge shared footing, the Gate must record that:

1. every contributing source and method has provenance and a compatible version;
2. the shared purpose is explicit and narrower than any source grant;
3. contribution and reuse consent are current, separable, and purpose-compatible;
4. revocation can remove the candidate and prevent later retrieval without requiring disclosure of the revoked material;
5. uncertainty, known failure conditions, and the limits of the represented task family remain attached;
6. a person with standing can contest, correct, or refuse the consolidation;
7. source and procedure versions are pinned, and regeneration detects incompatible drift;
8. privacy review confirms that de-instantiation did not merely disguise person- or task-bound material;
9. a human with standing approves the crossing and its permitted audience; and
10. held-out execution confirms no material performance degradation for the declared family and conditions.

Admission follows `local execution → de-instantiation → family consolidation → execution gate → shared procedural prior`. Withdrawal reverses the direction: retrieve only an authorized prior, then regenerate present-task detail locally. Failure of any check keeps the candidate in its private well or refuses it; performance cannot override sovereignty.

## Progressive-disclosure contract

Each response should expose:

1. the minimum sufficient answer;
2. source and receipt status;
3. unresolved or contested material;
4. available deeper branches;
5. the cost or authority change required to enter them.

Deeper branches remain uncomputed until selected unless a safety-critical licence requires advance work.

## Family and social-use constraint

No Well Registry or Monitoring Well may become a covert registry of curiosity, family risk, belief, psychology, or social standing. Deduplication identifiers must be minimized, purpose-bound, access-controlled, and deleted when their operational purpose ends.

## Pilot success criteria

A pilot succeeds only if, at equivalent or better valid-outcome quality:

- total model tokens decline;
- frontier-model share declines;
- clarification and correction decline;
- source visibility and contestability do not decline;
- human assay backlog remains within the declared limit;
- no-flow boundaries remain intact;
- reusable contributions increase without increasing private extraction.

Electricity savings are reported separately from human-time savings.

## Reproducible pilot runner

Run:

```bash
pnpm --filter @workspace/scripts run benchmark:aquifer-pilot
```

The runner compares unrestricted full-packet use, Gate-constituted full-packet
use, and stratified deterministic retrieval with a smaller model tier. It writes
a derived summary to `aquifer-compute-pilot-results.md` (archive reference, not in public set) and a complete,
versioned observation record under `docs/benchmark-data/`.

The JSON record includes model tier, input/output tokens, retries, clarification
turns, latency, retrieval depth, source coverage, unresolved claims, corrections,
reversals, reuse hits, estimated or metered electricity, and independent
human-review fields. Machine judging is never recorded as human review.

Set `PILOT_REPETITIONS=3` and provide a complete `PILOT_REVIEW_FILE` before a
run can be considered for evidence-ledger promotion. A review file is a JSON
object keyed by `<repetition>:<scenario-id>:<condition>` with:

```json
{
  "1:fleet-trend:unrestricted": {
    "reviewMinutes": 2.5,
    "correctionCount": 0,
    "reversalCount": 0,
    "sourceCoverage": 1,
    "validOutcome": true,
    "reviewer": "independent-reviewer-id"
  }
}
```

`sourceCoverage` is the reviewer-assessed fraction of required sources correctly
represented in the answer. The reviewer identifier should be non-sensitive and
stable enough to audit.
The review file is fingerprinted and its non-sensitive reviewer identifiers are
preserved in the immutable run record. The runner reports generator and
evaluator token-factor electricity estimates separately and does not equate
token reduction with electricity reduction. It intentionally does not accept
ad-hoc meter totals: a future metering protocol must preserve matching hardware
boundaries, intervals, and generator/evaluator inclusion before comparative
metered values can be reported.
