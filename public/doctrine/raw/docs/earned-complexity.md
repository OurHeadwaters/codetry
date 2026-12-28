# Earned Complexity Principle

*Cross-cutting doctrine — applies to identity, vocabulary, anchoring, and capability unlocks.*

The system earns its complexity. Advanced features — persistent identity, DID/XRPL anchoring, full provenance, revocation, generational handoff — are never the price of entry. They are rewards that appear after the practitioner has generated something worth protecting.

---

## Core Pattern

1. **Start minimal.** Knowing Field session hash (Tier 0) or a simple account. No DID knowledge required. No vocabulary required.
2. **Practice generates value.** Format Signature, Personal Framework, Codetry Ledger entries, successful Sandman runs, Helping Hands contributions — each session produces something real.
3. **Nudge at the right moment.** A quiet, non-blocking invitation (e.g., `AnchorDidNudge`) appears only after meaningful engagement. It names what you could protect, not what you are failing to do.
4. **Earned reward.** Anchoring produces a visible badge or capability (`DidBadge`, Impact Module, etc.). The language names what you can now *do* — "Human + Token Capital", "persistent provenance and revocation" — not an abstract technical status.
5. **Superposition preserved.** The stronger credential coexists with lighter forms until a specific boundary (Gate crossing, generational transfer, external integration) requires resolution. Earning Tier 2 does not erase Tier 0 — it adds a layer.

---

## Why This Works

- Respects first-person sovereignty and varied intelligence paths — somatic practitioners are not blocked by crypto.
- Aligns with Codetry-First: practice precedes naming and anchoring (see `docs/codetry-superposition-briefing.md`).
- Reduces friction and intimidation at crypto/DID onboarding — the hardest steps happen server-side or after skin is in the game.
- Creates natural motivation — the practitioner sees concrete value before being asked to manage more complexity.
- Maintains strong cryptographic guarantees exactly where they matter (long-term provenance, consent, generational handoffs) without forcing them on newcomers.

---

## Implementation Examples

| Layer | Minimal entry | Nudge moment | Earned credential |
|-------|--------------|--------------|-------------------|
| Gatehouse membership | Wallet seed → derived DID (never typed by the practitioner) | `AnchorDidNudge` in Arc dashboard | `DidBadge` (copyable, links to `/identity`) |
| Personal practice track | Knowing Field session hash (v2: `hw-cosmos-v2:sha3-256:<hex>`) | After first completed Codetry run or Framework Builder session | Vocabulary anchored in the personal Ledger; future: DID-linked provenance |
| Capability unlock (Zone 3) | Base tier (no modules) | Impact Module enrollment | Full tier — `LearningLoopBadge` ("Human + Token Capital") |
| External collaborator | Discipline-specific briefing + seven format pills | Gate crossing (first Rename Test) | Watershed terms become earned handles, not imposed vocabulary |

---

## Tiered Identity Reference

The identity tiers this principle implies:

- **Tier 0 (entry):** No persistent identity — Knowing Field session hash only. No account required.
- **Tier 1 (personal ledger):** Simple account (email + passkey / WebAuthn). Pseudonymous participation supported.
- **Tier 2 (full provenance):** DID + XRPL anchoring, introduced after the practitioner has skin in the game — e.g., after first successful Codetry run or Framework Builder session.

Tier 2 is opt-in and never forces a Tier 0 or Tier 1 participant to upgrade. The system must function at every tier without degrading the experience for those who have not yet earned (or chosen) the higher tier.

---

## What This Principle Is Not

- Not a soft version of a hard requirement. Tiers are not "easy mode" and "real mode." Tier 0 is fully legitimate; some practitioners stay there by design.
- Not a delay tactic. The nudge appears when something worth protecting exists — not on a timer.
- Not a conversion funnel. The goal is sovereignty, not conversion. A practitioner who stays at Tier 0 indefinitely is not a failure.

---

## Companion Doctrine

- `docs/codetry-superposition-briefing.md` — Codetry-First entry architecture; vocabulary in superposition across intelligences
- `the-knowing-field.md` (archive reference, not in public set) — Tier 0 commitment hash; v1/v2 hash contract; Format Signature
- `gate-overview.md` (archive reference, not in public set) — Gate crossing as the identity-resolution moment
- `xrpl-did.md` (archive reference, not in public set) (if filed) — DID derivation from wallet seed; self-custody; three-way hash verify
- `docs/codetry-quantum-glossary.md` — the Ledger Superposition as structural physics (not just metaphor)
