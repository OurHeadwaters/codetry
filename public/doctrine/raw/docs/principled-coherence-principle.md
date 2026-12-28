# Principled Coherence Principle (PCP)

**Principle Name:** Principled Coherence Principle
**Short form:** PCP
**Role in the Duality Steering Protocol:** Invariant V — the fifth operational invariant of the Ethos Gate

---

## Body

A consistently held ethos acts as a stabilising program across conscious states. When the ethos is strong and intact, ethos-coherent branches become the majority trajectory of the steward's life arc, and outlier branches — those arising from low-executive-function or reduced-conscious-control states — become a statistical minority. The PCP does not demand perfection; it names the directional attractor. The ethos is the slow reference. Coherence is how you measure whether the slow reference is still running.

---

## Functional Transitions

### 1. Ethos as Stabilising Program
A named, consistently practised ethos functions as a background operating program. It does not require conscious activation on every decision — it shapes the majority of branches by probability. The Ethos Gate's job is to detect when a proposal would write *against* that program, not to police every micro-action.

### 2. Outlier Branch Prioritisation
Branches that arise from low-executive-function states (fatigue, grief, coercion, overwhelm, reduced duality capacity) are *outlier branches*. They are not erased or denied. They are flagged as candidates for integrative overlay rather than wholesale trajectory replacement. The PCP treats outlier branches as information, not failure.

### 3. Conscious Duality Capacity as Primary Metric
The steward's moment-to-moment capacity to hold both tracks of a duality (unconscious + conscious, heir-driven + self-directed) is treated as a first-class positive metric — on par with relational density and resource pressure improvements. Proposals that increase conscious duality capacity are weighted as net-positive contributions.

### 4. Dual-Track Preference
When duality tension is present, dual-track overlays (those that hold both states rather than collapsing to one) are the default proposal type. Single-track proposals are permitted but require a documented rationale for why holding both is not viable.

### 5. Heir Continuity Through Alignment
When heir-initiated proposals reference the steward's ethos explicitly, the coherence score between the proposal and the steward's named ethos is treated as an approximate measure of alignment quality. High alignment raises confidence in heir continuity proposals; low alignment triggers review rather than automatic hold.

---

## Invariants

1. **Ethos coherence is measurable.** An `ethos_alignment_score` (0.0–1.0, nullable) may be recorded on any Steward Coordinates entry or Gap Record to mark the relative distance between that moment's state and the steward's named ethos. Null = not assessed.

2. **Outlier branches are flagged, not removed.** An `outlier_branch_flag` (boolean, nullable) on Steward Coordinates and Gap Records marks entries where the recorded state is likely an outlier branch (low duality capacity). Flagging triggers integrative-overlay priority; it does not erase or exclude the record.

3. **Duality capacity is tracked positively.** Any steering proposal that increases conscious duality capacity (moves away from unconscious dominance) is counted as a positive delta — equivalent to improving relational density or reducing resource pressure.

---

## Interaction With Existing Elements

- **Invariant I (Duality Steering Principle):** The PCP extends Invariant I by naming *how* the majority trajectory is shaped — via ethos coherence, not by suppressing outlier states.
- **Invariant II (Consent and Passage Rule):** The PCP adds that a proposal materially contradicting the steward's ethos is a consent concern — the Ethos Gate's personal-ethos check operationalises this.
- **Invariant III (Overlay Immutability):** Outlier branches are never deleted; they are flagged and overlaid. The audit trail for outlier-branch overlays is the same permanent record.
- **Invariant IV (Heir and Continuity Rule):** Heir proposals with high ethos alignment scores benefit from a reduced review burden under the PCP. The alignment score is a confidence signal, not a bypass.
- **The Guardrail Manifest:** The PCP's non-negotiable invariants (flag-not-erase, positive-duality metric, dual-track default) are now encoded in the Ethos Gate's check-proposal route alongside the original four.
- **Sandmen (future):** `ethos_alignment_score` on coordinates is a candidate input for Sandmen's weighted score derivation — not yet factored; named here so the schema choice is deliberate when that work begins.

---

## Three Non-Negotiable Invariants (Summary Form)

1. Never erase an outlier branch — flag it and overlay it.
2. Conscious duality capacity increases count as positive contributions in all delta assessments.
3. Dual-track overlays are the default when duality tension is present; single-track proposals must be justified.
