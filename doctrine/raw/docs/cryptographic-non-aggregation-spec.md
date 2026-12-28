# Cryptographic Non-Aggregation — Implementation Spec

*Hardening item #2 from `threat-model-federation-surfaces.md` (archive reference, not in public set). Sequence priority: second (extend the same cryptographic discipline already applied to thought deposits to all multi-member views; blocking before any insurer-adjacent deployment).*

---

## Goal

"No aggregate visibility" must be a cryptographic guarantee, not a contract term. An operator or partner with full database credentials must not be able to produce a re-identifiable multi-member behavioral map without individual member keys.

---

## Design Principle

The thought deposit surface already demonstrates the pattern: client-side AES-GCM-256 encryption; server holds ciphertext; plaintext never reaches api-server. Extend the same discipline to any surface where multi-member behavioral aggregation would be possible.

---

## Threat Surface Inventory

Surfaces where an operator with DB access can currently produce a re-identifiable multi-member behavioral map:

| Surface | Table | Current state |
|---|---|---|
| Thought deposits | `thought_deposits` | **Closed** — client-side encrypted (August 2026) |
| Bright Side selections | `bright_side_*` | Open — behavioral data queryable per-member and in aggregate |
| Format signatures | `format_signatures` | Open — drift/vector data across members |
| Compass traces | `compass_traces` | Open — query history per member and aggregable |
| Calibration events | (bright_side calibration cols) | Open — timing + version data |
| Helping Hands / trust signals | `trust_signals`, HH task history | Open |

**Priority for this hardening item:** Bright Side behavioral data (highest sensitivity; most directly misaligned with actuarial counterparty incentives).

---

## Implementation Layers

### Layer 1 — Deny-by-default on bulk export endpoints

Immediate, no schema change required:

- Any endpoint that returns multiple members' behavioral rows in a single response must require per-member key authorization OR be restricted to the member themselves
- Add explicit middleware: `requireSingleMemberScope` — any query including a `contextSlug` without a `residentAlias` binding is rejected with 403
- Audit existing Bright Side routes for unscoped multi-member paths; close each one

### Layer 2 — Constrained aggregation service

Operators and partners who legitimately need population-level statistics (e.g. "what fraction of members are at Level 2 deposits?") receive only differentially private aggregates:

- A dedicated `/api/gatehouse/aggregate` endpoint accepts aggregate queries
- Results are subject to a configurable noise floor (ε-differential privacy; initial ε = 1.0)
- Raw row access is never returned; only counts, means, and distributions with noise added
- The aggregation service is isolated from the raw DB connection used by member-facing routes

### Layer 3 — Per-member envelope encryption (implemented August 2026)

For the highest-sensitivity columns (Bright Side selection vectors, format signature drift vectors):

- Each member's rows are encrypted with AES-256-GCM using the per-member key issued at PMC creation time
- The server stores ciphertext; the member's client (facility integration) decrypts on read by supplying `X-Member-Key`
- Multi-member aggregate queries physically cannot be answered without the per-member keys — DB-level SELECT returns only `{"encrypted":true}` sentinels
- Matches the posture already achieved for PMC Memory Profile content

**Surfaces covered by Layer 3:**

| Surface | Column(s) | Mechanism |
|---|---|---|
| Bright Side PMC (Memory Profile) | `claim_data`, `raw_credential` | `encrypted_claim_data` + `encrypted_raw_credential` in `verifiable_credentials` |
| Bright Side Selection Events | `claim_data`, `raw_credential` | Same columns; encrypted when caller supplies `X-Member-Key` on `POST /selection` |
| Bright Side Hereditary Context — curated format signatures | `curated_format_signatures` | `encrypted_curated_format_signatures` + nonce in `bright_side_hereditary_contexts` |
| Bright Side Hereditary Context — slow reference entries | `slow_reference_entries` | `encrypted_slow_reference_entries` + nonce in `bright_side_hereditary_contexts` |

**Key lifecycle:** The 256-bit member key is generated at PMC issuance and returned once to the calling facility integration. It is never stored server-side. The server retains only a SHA-256 fingerprint (first 16 hex chars) to verify the correct key is supplied on read without storing the key itself.

**Migration path for existing rows:** Legacy plaintext rows remain accessible as before. On next PMC re-issuance, a new key is generated and subsequent selection events + hereditary context writes can be encrypted. The GET routes handle both legacy (plaintext) and encrypted rows transparently.

**Care-handoff workflow compat:** The `acknowledged_at` and `acknowledged_by_did` columns were added to `verifiable_credentials` as dedicated plaintext fields so the staff acknowledgement workflow continues to function correctly when `claim_data` is the encrypted sentinel. The care-handoffs selection feed uses `subject_did LIKE 'urn:bright-side:<facilitySlug>:%'` for facility scoping (rather than parsing encrypted `claim_data`) so facility staff can see that selections exist even when behavioral content is encrypted.

---

## Partner Contract Language

Any future partner contract must reference the cryptographic guarantee rather than a policy promise:

> "Aggregate visibility across individual members' behavioral records is technically impossible without per-member cryptographic authorization. This is not a policy commitment; it is an architectural constraint enforced by the system design.
>
> Specifically: Bright Side selection vectors (gaze-selected choices), format signature drift vectors (curated format-signature patterns), and Memory Profile records are each encrypted with a unique 256-bit AES-GCM key held exclusively by the member's designated facility integration. The Headwaters system stores only ciphertext and a public key fingerprint. No server-side code path — and no database administrator with full credentials — can produce a re-identifiable multi-member behavioral map without the cooperation of each individual member's keyholder. This is Layer 3 of the cryptographic non-aggregation architecture documented in the system's open threat model."

Co-operative and aligned-member anchors (not actuarial) are the preferred counterparty class. The federation doctrine must name this preference explicitly.

**Actuarial counterparty requirement:** Any actuarial or insurance-adjacent partner requires all three layers to be active AND verified for their integration before deployment:
- Layer 1: Single-member scope enforcement on all API endpoints ✓
- Layer 2: Differentially private aggregation service (ε = 1.0) ✓
- Layer 3: Per-member envelope encryption on all behavioral columns ✓

---

## Doctrine Updates

- `sovereign-core-trajectory.md` (archive reference, not in public set) — replace "no aggregate visibility" (contract framing) with the cryptographic guarantee description and the three-layer implementation model
- `codetry-federation.md` (archive reference, not in public set) (or equivalent) — add preferred counterparty class language (co-operative > aligned-distribution > actuarial; actuarial requires Layer 3 before deployment)

---

## Acceptance Test

1. Obtain full database credentials for a test operator
2. Attempt to query `SELECT * FROM bright_side_*` filtered only by `context_slug` (no `resident_alias`) — must be blocked at the application layer (403) and ideally unproductive even at the DB layer (row-level security)
3. Request an aggregate from the constrained aggregation endpoint — receive a noisy count/mean, not raw rows
4. Demonstrate that the noisy result cannot be de-noised across repeated queries (ε-DP budget enforced per operator per time window)
5. Update partner contract template to reference the cryptographic guarantee

---

## Relevant Files

- `artifacts/api-server/src/routes/gatehouse-bright-side.ts` — audit for unscoped multi-member queries
- `artifacts/api-server/src/middlewares/` — add `requireSingleMemberScope`
- `lib/db/src/schema/` — Bright Side tables (candidate for row-level security)
- `sovereign-core-trajectory.md` (archive reference, not in public set) — doctrine update
