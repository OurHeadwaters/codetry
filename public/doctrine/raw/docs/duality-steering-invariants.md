# Duality Steering Invariants

*Doctrine · Headwaters · Filed July 14, 2026*

**Version:** 0.1 · initial declaration

> **Disclaimer:** These invariants are not enforcement code, policy documents, or contractual obligations. They are the named principles any implementation of the Duality Steering Protocol must hold itself against. The Gate is soft: drift is named, not blocked. A steward retains standing to cross any invariant they named — but the crossing must be explicit and logged, never silent. "Nothing crosses invisibly" is the only hard rule.

---

## What this names

Four invariants — abstract, domain-agnostic — that any implementation of the Duality Steering Protocol must check itself against before advancing a steering action from proposed to applied. These live in the Ethos Keeper, not in The Arc, because they define *roles and limits*, not mechanics. The concrete schemas, tables, and API routes that implement the protocol live in `consciousness-coordinates.md` (archive reference, not in public set) and the Living Ledger Phase 1 DB. These invariants are what those mechanics must never violate.

The split is deliberate: the Ethos Keeper is lightweight, abstract, and slow to change. The protocol implementation can evolve freely — adding axes, substrates, overlays, XRPL anchoring — as long as every change it makes can still be checked against these four invariants. Future implementations on other substrates (a different database, a mobile surface, a VC-anchored ledger) inherit the same four invariants without inheriting the implementation.

---

## The Four Invariants

### I. Duality Steering Principle

All micro-steering must originate from a detected duality gap — a formally flagged `gap_record` with `status = 'open'`. No steering action may be proposed, validated, or applied without a traceable gap origin. Wave-free overlays are the only permitted modification mechanism. The base trajectory (`steward_coordinates` entries) remains immutable once written. All changes are auditable, and reversible where the substrate permits.

*In plain terms:* the steward does not steer toward a feeling. They steer toward a detected gap, through a named mechanism, leaving the original record untouched.

### II. Consent and Passage Rule

A SteeringProposal may only advance from `draft → validated` when three conditions are simultaneously true:

1. The coordinate entries the proposal touches carry `consent_scope.overlay_allowed = true` where applicable — the steward has pre-consented to overlay modification at the entry level.
2. The proposal's `expected_delta` produces no net negative impact on relational density, resource pressure, or affect coherence — the steering improves or holds steady, it does not trade one axis for another without naming the trade.
3. The steward's personal ethos (from `steward_ethos`) is not materially contradicted by the proposed action — the Ethos Gate check is the named crossing point for this condition.

A proposal that fails any of these three must remain in `draft` until the steward explicitly overrides and names why. The override is permitted; the silence is not.

### III. Overlay Immutability

Overlays are additive or attenuative layers only — they annotate, reweight, or frame base coordinate entries, but they do not delete or mutate them. An applied overlay may be deprecated or rolled back, but its audit trail (including the `ethos_gate_check` result that permitted its application) is permanent. A rolled-back overlay is not erased; it is marked deprecated, with the reversal itself logged.

*The practical consequence:* a steward can always reconstruct what was true before any steering intervention, and what gate check passed it through.

### IV. Heir and Continuity Rule

Steering actions proposed for a proxy or heir context — where `proposed_by = 'heir'` or `'system'` — may only use pre-consented templates that the steward has explicitly approved in advance. Proxy steering is a bridge to full conscious reinhabitation, not a destination. A steward's unconscious or absent context is a gap to be addressed, not a standing permission to steer on their behalf.

Any heir-proposed or system-proposed action requires a higher consent threshold than a self-proposed one. The Ethos Gate check result for a proxy-proposed action must explicitly pass this invariant before the proposal may advance — the automated origin alone is insufficient.

---

## How the Gate Check Works

The `POST /api/ethos/check-proposal` endpoint enforces these invariants at the API layer. It evaluates a proposed action against:

1. All four invariants (hardcoded — these are doctrine constants, not per-steward preferences)
2. The steward's personal ethos from `steward_ethos` (soft check — drift is named, not blocked)

The result is written back to `steering_proposals.ethos_gate_check` as a structured record: which invariants passed, whether the personal ethos was contradicted, and an overall recommendation (`proceed` / `review` / `hold`). The endpoint fails gracefully — if the model is unreachable or the steward has no ethos set, it returns a soft-pass result and never appears to block on a system error.

---

## Why This Split Works

The protocol mechanics (gap detection, proposal creation, overlay application, XRPL anchoring) evolve in The Arc as the Living Ledger matures. These four invariants do not. Keeping them separate means:

- A future substrate (a different database, a mobile surface, a zk-circuit enforcer) can implement the full protocol without re-deriving the invariant layer — it just checks against this file.
- The Ethos Keeper stays lightweight: four named principles, no implementation detail. It can be versioned, amended, and signed by the steward independently of the code.
- The invariants can be checked against any AI output that touches the Living Ledger, not just against steering proposals — because they are stated abstractly enough to generalize.

---

## Cross-References

- `consciousness-coordinates.md` (archive reference, not in public set) — the Living Ledger doctrine; §6 (Duality Steering Protocol) is what these invariants guard
- `the-ethos-gate.md` (archive reference, not in public set) — the Gate doctrine; the soft-check model and "nothing crosses invisibly" discipline this file inherits
- `guardrail-manifest.md` (archive reference, not in public set) — the broader Guardrail framework; these invariants are a domain-specific application of the same pattern
- `agent-topology.md` (archive reference, not in public set) § InvariantGuard — the four invariants defined here are what the InvariantGuard monitors at the agent execution layer; the topological framing in that section (torsion as continuous deformation, no path between "within scope" and "outside scope" avoids registration) names precisely why these invariants hold as structural necessities rather than instructions

---

## What This Is Not

- **Not a technical spec.** The API endpoints, DB schemas, and overlay mechanics live in The Arc and the Living Ledger Phase 1 codebase — this file does not specify them.
- **Not a replacement for the steward's personal ethos.** The `steward_ethos` record is per-steward and authored by the steward. These invariants are system-level doctrine that any steward's implementation inherits.
- **Not a hard block.** The Ethos Gate is explicitly soft: a steward can override any check result, as long as the override is named and visible. These invariants make drift legible; they do not make it impossible.
- **Not frozen forever.** These invariants may be amended through the same doctrine process used to file them — a new version number, a named change, and a cross-reference in this file's history.

---

*Filed July 14, 2026. Version 0.1. Developed in dialogue with Grok (xAI) during the Living Ledger Phase 1 session. Companion to `consciousness-coordinates.md` (archive reference, not in public set).*
