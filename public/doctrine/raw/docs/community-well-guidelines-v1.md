# Community Well Guidelines — Version 1.0.0

*Zone 3 · Headwaters Watershed · Effective July 2026*

*Document key: `community-well-guidelines` — anchored on XRPL via transaction memo for tamper-evidence. See `lib/db/src/schema/guideline-versions.ts` and `artifacts/sandmen/headwaters-benefit-engine/xrpl/well_anchor.py`.*

---

## 1. Purpose

The Community Well is a minimal mutual-aid pool inside Zone 3 (the Greenhouse / Member Circle). It holds BENEFIT IOUs, yields from community activity, and optional small deal fees. Its purpose is narrow: to buffer members through genuine gaps that the member's own Zone 1 (Kitchen Table) planning could not absorb — and to do so in a way that strengthens the community's structural capacity rather than creating dependency.

The Well is not an insurance product, a grant program, or a safety net. It is a single-direction assist for members already operating inside the community's personal-responsibility framework.

---

## 2. Principles

**Personal responsibility first.** A Well request is not the first step; it is a last step after the member has applied their own Kitchen Table reserves, their Zone 2 income levers, and their Zone 3 mutual-aid network. The request form requires a written personal-responsibility statement before submission.

**Structural benefit only.** The Well funds gaps that have a clear, named structural cause — a deal milestone failure, an emergency, an operational gap the co-op itself depends on. It does not fund ongoing shortfalls, lifestyle choices, or sunk costs that belong in Zone 2 planning.

**Parametric where possible.** The clearest Well disbursements are triggered by a named, verifiable condition: a deal milestone did not complete by a stated date, a harvest event was cancelled by weather, a critical member role went unfilled. Parametric triggers make approval faster and remove subjectivity.

**Reversibility and proportion.** The Well disburses the minimum needed to restore function, not the maximum requested. Approved amounts are proportionate to the community's current Well pool balance and the requesting member's contribution history.

**Transparency without exposure.** The pool balance, open request count, and aggregate disbursement are visible in the Sandmen steward dashboard. Individual request details are visible only to the requestor, the reviewing steward, and the tenant admin.

---

## 3. Participation Gate

To submit a Well request, a member must:

1. **Hold an active XRPL wallet address** registered with the Reservoir (Zone 3 producer wallet, trustline status "active").
2. **Have at least one recorded Helping Hands task** as a worker within the last 90 days — the Well is for members who are contributing, not simply enrolled.
3. **Have a Trust Signal net score ≥ −0.3** — a member with a substantially negative trust signal record is not eligible until the record improves or a steward waiver is granted.

These three conditions are checked at submission time; the API returns a clear error if any are not met.

---

## 4. Shareable Needs (Approved Categories)

**deal_milestone_failure** — A named, time-bounded deal milestone did not complete. The member can name the milestone, the expected date, and the resulting gap. Parametric trigger: milestone timestamp + completion status on record.

**emergency_mutual_aid** — A short-term emergency (health, housing, food security, tools). Must be acute (recent onset), have a named resolution path, and be outside the member's current Kitchen Table plan.

**operational_gap** — A co-op operation that the community depends on has a critical gap a member can fill. The co-op steward must co-sign the request. Disbursement flows through the member to the operational expense, not to the member's personal account.

**other** — Discretionary. Requires a fuller written narrative and a longer review period. Used sparingly.

---

## 5. Personal Responsibility Statement (Required)

Every request must include a written statement (minimum 100 characters) covering:

1. What I have already done to address this gap using my own resources.
2. Why those resources are not sufficient.
3. What my plan is to restore my own capacity after this Well disbursement.

This statement is not evaluated for quality — it is a Gate crossing. The act of writing it is part of the process.

---

## 6. Exclusions

The Well does not fund:

- **Ongoing income shortfalls** that belong in Zone 2 planning.
- **Investment losses** in deals the member chose outside the community's oversight.
- **Tax obligations** or legal fees.
- **Requests from members who have active unresolved slash signals** without a steward waiver.
- **Requests submitted within 30 days of a previous approved disbursement** (per-member rate limit, v1).
- **Amounts exceeding 10% of the current pool balance** in a single disbursement.

---

## 7. Process

1. **Submit** — Member submits via `POST /api/zone3/well/request` (authenticated, wallet-linked).
2. **Gate check** — API verifies participation gate (wallet, HH tasks, trust score).
3. **Under review** — Steward receives notification; has 5 business days to review.
4. **Decision** — Steward marks approved or denied with a review note.
5. **Disbursement** — If approved, BENEFIT IOU transfer via existing Reservoir path (see `artifacts/api-server/src/routes/zone3.ts`). The txid is recorded in `community_well_grants`.
6. **Closed** — Request is marked closed when the disbursement settles or the member indicates the gap is resolved.

---

## 8. Version Control

This document is versioned and hash-anchored. A change to any section requires:

1. Incrementing the version (semver).
2. Writing a new row in `guideline_versions` with the new content hash.
3. Anchoring the hash on XRPL via `well_anchor.py::build_anchor_memo_hook`.
4. Noting the change and rationale in the `notes` field.

Backward compatibility: active Well requests reference the `guideline_version_id` at time of submission. Requests submitted under v1.0.0 are evaluated against v1.0.0, even after a v1.1.0 is published.

---

## 9. Governance

In v1, Well governance is steward-reviewed — a single designated Zone 3 steward makes disbursement decisions. No on-chain voting or multi-sig is required for v1. This is deliberately simple.

Future governance considerations (out of scope for v1):

- Multi-steward review quorum for requests above a threshold.
- On-chain escrow conditions replacing steward approval.
- Community-wide visibility and comment period before approval.

Slashing disputes (when a steward believes a slash signal was applied incorrectly) are resolved through direct conversation in v1, not automated tooling.

---

## 10. Relationship to Trust Signals

A member's Trust Signal record influences Well eligibility (see § 3) but does not determine disbursement amount. A member with a strong positive trust record is not entitled to a larger disbursement; a member with a near-threshold record is not penalized for size.

Trust signals are soft, advisory, and reversible. They are one input to the Sandman health scoring system (AvalancheHealthScore / FrustrationIndex), not a hard gate.

---

*Version history: 1.0.0 — Initial publication, July 2026.*
