# Zone 3 Volunteer Trust Layer

*Architecture + User Flows · Headwaters — Zone 3 · July 2026*

---

## Overview

The Zone 3 volunteer trust layer is a lightweight, opt-in peer-signal system inside the Greenhouse / Member Circle. It is not a reputation product, token, or standalone artifact — it is an additive input to the existing Sandman nightly pipeline (AvalancheHealthScore / FrustrationIndex) and a gate for the Community Well mutual-aid pool.

*On measurement and participation:* The trust layer is designed to be inhabited by the people it measures — not applied to them from outside. Observation-while-doing (members signaling from inside their own task participation) produces reliable trust signals; external scoring imposed without member participation suppresses self-organization and does not produce the cascade geometry the Sandman is designed to read. The same principle applies at the individual scale in `docs/tidal-leakage.md` and is formalized in `docs/measurement-integrity-checklist.md`. The distinction between participating-measurement and external-measurement is not cosmetic — it is the structural condition the trust layer requires to function correctly.

The trust layer has three components:

1. **Trust Signals** — wallet-linked reviews (thumbs up/neutral/down), vouches, and slashes submitted by one XRPL participant about another.
2. **Anti-Collusion Weighting** — signals from low-health accounts count less; slashes and bad gate histories pull scores down. The weighting is additive to (not a replacement of) the power-law and spin-glass computations.
3. **Community Well** — a minimal mutual-aid pool funded by BENEFIT IOUs. Access is gated by trust signal record and Helping Hands activity.

All three build inside the current Sandman pipeline, Reservoir, and steward dashboard with no new artifact.

---

## Data Model

### trust_signals

Wallet-linked peer signal. See `lib/db/src/schema/trust-signals.ts`.

Key fields:
- `submitterWallet` + `subjectWallet` — both XRPL r-addresses
- `signal` — `review_up | review_neutral | review_down | vouch | slash`
- `submitterHealthScore` — snapshot of the submitter's AvalancheHealthScore at submission time (anti-collusion anchor)
- `weightedScore` — computed influence, in [-1.0, +1.0], accounting for submitter health
- `status` — `active | retracted | slashed`

### community_well_requests / community_well_grants

See `lib/db/src/schema/community-well.ts`. Each request tracks the full lifecycle; a grant row is written when BENEFIT IOUs are disbursed.

### guideline_versions

See `lib/db/src/schema/guideline-versions.ts`. Stores version, content hash, and XRPL anchor tx hash for Community Well Guidelines and other Zone 3 governance documents.

---

## API Endpoints

### Trust Signals

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/zone3/trust/signal` | session | Submit a review, vouch, or slash |
| GET | `/api/zone3/trust/signals` | session | List recent signals (own + subject filter) |
| GET | `/api/zone3/trust/summary/:wallet` | session | Trust summary for a wallet |
| PATCH | `/api/zone3/trust/signals/:id/retract` | session (owner) | Retract a previously submitted signal |

### Community Well

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/zone3/well/request` | session | Submit a Well support request |
| GET | `/api/zone3/well/status` | session | Current Well status (pool, counts) |
| GET | `/api/zone3/well/requests` | session | List requests (own or steward view) |
| PATCH | `/api/zone3/well/requests/:id/review` | session + admin | Steward approval/denial |

---

## Sandman Integration

The Sandman nightly Phase 2 script (`scripts/sandman_phase2.py`) now includes a `compute_trust_score_modifier()` step after the Ising computation:

1. **Fetch recent signals** — reads `trust_signals` from the DB for the last 30 days (active, non-retracted).
2. **Weight by submitter health** — a submitter with `submitterHealthScore < 0.3` contributes ≤10% of normal weight; a submitter with `submitterHealthScore ≥ 0.7` contributes 100%.
3. **Compute community-level modifier** — the sum of weighted scores, clamped to [-0.1, +0.1], is applied additively to the AvalancheHealthScore.
4. **Slash reflection** — each active slash subtracts an additional fixed penalty from the community modifier.
5. **Output** — `trust_modifier` and `trust_signal_stats` are included in `phase2_report.json`.

The modifier is intentionally bounded small (max ±10 points on the 0–100 scale) to keep it advisory. It cannot move the score past "ready pile" or below "insufficient data" on its own.

---

## XRPL Anchoring

When the Well Guidelines are published or updated:

1. `compute_document_hash(doc_text)` in `well_anchor.py` produces a SHA-256 hex digest.
2. `build_anchor_memo_hook(reservoir_account, document_key, version, content_hash)` builds a 1-drop self-payment transaction with the hash encoded in a `Memo` field.
3. The steward signs and submits the transaction via the standard XRPL signing workflow.
4. The resulting tx hash and ledger index are written back to `guideline_versions`.

The same pattern is available for major gate updates — any governance document can be anchored with `build_anchor_memo_hook`.

---

## Dashboard (Circuit Status)

The Sandmen steward Circuit Status page (`artifacts/sandmen/steward/pages/0_Circuit_Status.py`) now includes:

**Trust Signals panel:**
- Count of recent signals by type (last 30 days)
- Trust score modifier applied to AvalancheHealthScore
- Any active slash count

**Community Well panel:**
- Well pool balance (BENEFIT IOU, from Reservoir)
- Open + approved request counts
- Most recent disbursement date

Both panels show a quiet "no data yet" state when the trust layer has no activity.

---

## Anti-Collusion Design

The key anti-collusion mechanism is the `submitterHealthScore` snapshot:

```
weight(submitter) = clamp(submitterHealthScore / 0.7, 0.1, 1.0)
```

A submitter with AHS = 0.0 contributes ~14% of a normal signal's weight. A submitter with AHS = 0.7+ contributes 100%. This means a coordinated group of low-health accounts cannot meaningfully inflate or deflate a subject's trust score.

Slash signals additionally require steward review before they affect Well eligibility — they are not self-executing.

---

## Rollback / Disable

To disable the trust layer without code changes:

1. Set `DISABLE_TRUST_LAYER=true` in the API server environment — the `/api/zone3/trust/*` and `/api/zone3/well/*` endpoints return 503.
2. The Sandman Phase 2 script skips the trust modifier step when the DB fetch fails or returns no signals (graceful fallback).
3. The Circuit Status dashboard hides the trust/well panels when no data is present.

---

## Out of Scope (v1)

- Hard-gate blocking (trust layer is always soft/advisory, per Ethos Gate philosophy)
- Full on-chain governance or multi-sig voting for slashing disputes
- Cross-project reputation portability
- Automated sybil/fraud detection beyond AHS-based weighting
- RevenueCat / Stripe for Well pool funding (uses BENEFIT IOUs only)
