# Codetry — Social Physics, ZK Layer, and XRPL Anchoring

*Doctrine · Headwaters*

*Written June 2026. Canonical grounding for the three-pass structure, Grain/Pile role separation, SOC avalanche naming authority, sovereignty failure signals, ZK circuit design intent, and XRPL DID anchoring. Read this file before touching any Codetry review process, Sandmen dashboard logic, ZK proof circuit, or XRPL wallet anchoring feature.*

---

## 1. The Three-Pass Structure: Hurd, Lime, and Water

Codetry output is not a single computation. It moves through three passes. Every pass is necessary. No pass can substitute for another.

### Hurd Pass

Hurd maps the community's own vocabulary onto the measurement surface. Before any score is computed or any model produces output, the words that the community actually uses in meetings, in referrals, in disputes, and in celebrations are captured and preserved as the primary lexical register.

This pass does not interpret or evaluate vocabulary. It records what people call things when they are not thinking about the model. A Hurd pass is successful when a person who has never seen the Codetry interface would recognize every noun in the output as language that already belonged to the community.

### Lime Pass

Lime hardens and structures the concepts surfaced in the Hurd pass through structural lineage: Evans (Ubiquitous Language), Lakoff (metaphor as thought structure), Nielsen (system/real-world match), and the accumulated naming-things discipline. This pass tests whether the community's vocabulary maps cleanly onto the structural concepts in the model — and where it does not, the gap is named, not papered over.

The Lime pass is the part that outlasts any single practitioner. It is the institutional memory of how the naming was done and what lineage it drew from. It hardens so the community can rely on it without the original practitioner in the room.

### Water Pass

Water is the practitioner's contextual, ethical, and relational judgment. It activates the output — or withholds it.

**The Water pass is the only pass that can say: "Not yet, or not this way."**

This is not a veto of the other two passes. It is the recognition that a structurally sound, lexically grounded output can still be premature, harmful, or incomplete relative to where the community actually is. The practitioner who holds the Water pass is not the one who built the model or ran the scores. They are the one who knows whether surfacing this output in this room at this moment serves the people in it.

Water does not stay in the wall. The practitioner's presence is the activator, not the permanent fixture. Once the work is done, the water leaves and what remains is hurd + lime.

The Water pass is what protects the system against premature operationalization: the use of a technically correct output to foreclose a question the community has not yet finished asking in its own terms.

---

## 2. Sovereignty Erosion: Three Failure Modes of the Water Pass

The Water pass does not fail catastrophically. It erodes. Three specific mechanisms drive the erosion, each observable before the data reflects captured priorities.

### Failure Mode 1 — Language Drift

Model vocabulary replaces community vocabulary in meeting speech. The nouns Codetry uses to describe community dynamics begin appearing in how stewards frame questions to each other, before those stewards have framed the question in their own terms.

The Sandpile's language was supposed to map onto community language. When the direction reverses — when community language maps onto Sandpile language — the Hurd pass has inverted.

### Failure Mode 2 — Scoring Model Co-option

Physics parameters are quietly retuned under the banner of "accuracy improvement." The retuning is technically defensible but shifts whose questions the model is oriented toward answering. The model becomes more accurate at answering questions its builders find interesting and less oriented toward the community's own diagnostic needs.

This failure mode is invisible until the outputs feel slightly foreign — recognizably related to community reality but no longer generated from it.

### Failure Mode 3 — Trust Migration

The phrase "the model says..." begins to outweigh "we, as stewards, decide..." in deliberation. The Codetry output moves from evidence to authority. The Water pass is still nominally present but functions as a formality rather than a genuine check.

### The Earliest Detectable Signal

The earliest and most reliably detectable signal of Water pass erosion is meeting language:

> **"Let's run it by the model first"** — appearing before the community has framed the question in its own terms.

When this phrase precedes question-framing rather than following it, the inversion is underway. No data analysis is needed at this point. The signal is linguistic and audible.

---

## 3. Grain vs. Pile Role Separation

### The Three-Layer Rule

Role separation in the Codetry/Sandman system is not policy. It is structural physics. Three layers enforce it.

**Layer 1 — Role Separation is Primary**

Earth Kit practitioners are grain-adders. They are present with the community: witnessing lifecycle crossings, adding grains to the pile through direct relational contact, stamping moments into record. Sandmen are pile-readers. They work with the measurement surface: cascades, spin alignment, percolation depth, power-law structural capacity.

These are different jobs. They require different orientations. A grain-adder is attending to the particular person in front of them. A pile-reader is attending to the aggregate dynamics of the whole. Both orientations are necessary. Neither can do the other's work without corrupting it.

**Layer 2 — Tool Separation Reinforces It**

Earth Kit uses stamps and witnessed tasks as its instruments — the particular, the relational, the named crossing. Sandman uses the measurement surface — the aggregate, the statistical, the phase-space reading. The tools are built to enforce the orientation. Someone using both sets of tools in the same event is not a versatile practitioner; they are introducing an architectural defect.

**Layer 3 — Physics-Model Reinforcement**

The sandpile model requires slow-driving and fast-dissipation to maintain self-organized criticality. An observer who both adds grains and reads the pile in real time introduces observation bias that destroys the genuine SOC signature. The pile's behavior changes when the observer's addition decisions are influenced by their own real-time pile-reading. The physics breaks, not just the policy.

### The Operational Rule

A person may move between roles across different events or seasons. A practitioner who served as a grain-adder in the spring cohort may serve as a pile-reader in the autumn review — provided the events are distinct and the decision cycles do not overlap.

**A person may never serve both roles within the same event or decision cycle.**

This separation is **structurally enforced, not just socially expected.** Collapsing the roles breaks the physics. It cannot be negotiated away by appealing to trust, efficiency, or the practitioner's demonstrated integrity.

### UI Design Requirement for the Sandmen App

Any future agent building the Sandmen dashboard must implement the following behaviour:

> If a steward who submitted grains in a given event or cycle attempts to access the pile-reading dashboard for that same cycle, the app surfaces a named tension — not a hard block — visible at the point of access:
>
> *"You added grains in this cycle. Reading the pile now introduces observer bias."*

This is a required behaviour, not a suggestion. The physics demands it. The message must name the tension explicitly. A hard block would be paternalistic; a silent permission would be dishonest. The named tension is the correct instrument — it respects the practitioner's agency while making the structural risk visible.

---

## 4. SOC Avalanche Definition and Naming Authority

### What Counts as a Community Avalanche

A community avalanche is any coherent, propagating cascade of benefit or coordination whose size distribution follows — or is tested against — a power law.

Concrete examples:
- A witnessed task that triggers a chain of referrals across previously disconnected community members
- A governance decision that rapidly shifts coordination behavior across multiple zones
- A trust collapse that spreads faster than normal diffusion processes would predict
- A cluster of Money Machine Eave Flows that shifts percolation coverage across a watershed

An avalanche is not simply a large event. It is a cascade with a specific structural signature: the propagation reaches further than linear diffusion would carry it, and the size distribution across comparable events approaches a power law.

### Two-Stage Naming Authority

**Phase 1 — Statistical Finding (Sandman)**

The Sandman reader surfaces the statistical finding. Something in the pile-reading instruments — cascade reach, power-law fit, percolation shift — shows a signature consistent with an avalanche. This finding is named as a candidate: "we observed something that looks like an avalanche in the [time period/zone/cohort]."

**Phase 2 — Operational Validity (Codetry Review)**

A statistical finding becomes operationally valid only after a Codetry review has passed all three passes. Hurd maps what the community was calling the event in its own language. Lime checks whether the cascade signature is structurally consistent with what the community experienced. Water determines whether naming it an avalanche serves the community's current capacity to work with that information.

**The community retains the right to accept, reject, or re-name the event after the Codetry review.** The physics model cannot unilaterally declare an avalanche. The Sandman reader cannot declare it. The Codetry process provides the framework for the community to name it in their own terms — or to decline naming it entirely.

An unnamed avalanche is not an error. Sometimes the community is not ready to work with that language. The Water pass holds the space for "not yet."

---

## 5. Re-contextualization Cadence

Codetry outputs are not permanent fixtures. They are readings taken at a moment in a community's life. The community changes; the output must be re-contextualized or it fossilizes.

### Trigger-Based Reviews

A re-contextualization review is held when any of the following occurs:
- An avalanche is named (the naming itself requires an immediate Codetry review)
- A governance decision uses Codetry output as a direct input
- A new season or cohort begins
- A previously skipped review is recovered from (see below)

### Seasonal Minimum

At minimum, one re-contextualization review per natural or community cycle — even if nothing dramatic occurred. The seasonal minimum is not an administrative requirement. It is the mechanism that keeps the Water pass from atrophying during quiet periods.

### What Causes Skipping

Two conditions reliably produce skipped reviews:
- **High-activity / high-trust periods:** when everything feels like it is working, the review feels unnecessary. This is precisely when skipping is most dangerous.
- **Technical steward dominance:** when the people closest to the measurement surface are also the ones setting the review schedule, reviews drift toward "when the data is ready" rather than "when the community needs to name what it is experiencing."

### Consequences of Skipping

When reviews are skipped:
- Output drifts from lived reality
- Language fossilizes — the Hurd pass from the last review hardens without being refreshed
- The Water pass atrophies — the practitioner's judgment is not exercised and the skill weakens
- The system becomes technocratic while still sounding community-owned: the vocabulary is community language, but the orientation is model-first

### The Recovery Rule

A skipped review is itself an event that must be named and recovered from. The recovery is not just running the skipped review. It is naming what was skipped, acknowledging what may have drifted during the gap, and running the Hurd pass fresh — not assuming the prior vocabulary still holds. The gap is part of the record.

---

## 6. Sovereignty Failure Mode and Pre-Data Signals

Sovereignty over Codetry output erodes in a specific sequence. These signals appear before the data reflects captured priorities. The community still has time to re-assert the Water pass at every stage.

### Ordered Warning Signs

**(1)** "Let's run it through the model" precedes community question-framing. The model is consulted before the community has said what it is trying to find out. (See Section 2 — earliest detectable signal.)

**(2)** Codetry reviews are scheduled by the measurement team rather than emerging from practitioner needs. The measurement team sets the cadence. The community receives reviews rather than calling for them.

**(3)** "The model recommends..." appears in deliberation without a preceding Water-pass discussion. The output is cited as a recommendation without the community having passed it through the three passes. The Lime is treated as sufficient. The Water pass is skipped in practice even if it is nominally in the process description.

**(4)** External partners request "the HealthScore" as a standalone deliverable. The score is extracted from the three-pass context and treated as an independent measure. This is the strongest signal: once the score can be requested without the review that produced it, the review process has been rendered optional.

### The Recovery Window

These are pre-data signals. None of them requires waiting for the data to show drift. At every stage, the community can:
- Re-assert the Water pass in the next review
- Re-anchor in Hurd (run the vocabulary audit fresh, before the next model output is consulted)
- Name the signal explicitly in a stewards' meeting, without treating it as an accusation

The naming is the intervention. Once a sovereignty erosion signal is named in the community's own language, it becomes part of the Hurd record — and the Lime pass must account for it.

---

## 7. ZK Layer Intent and Circuit Design (Layer 3)

### The Goal

Layer 3 is the zero-knowledge proof layer. Its goal is to let Codetry produce verifiable outputs without exposing the underlying community data.

External partners, funders, and coordinating institutions often need to verify that a community-level health metric is within a claimed range. They do not need — and should not receive — the raw pile data that produced the score. The ZK layer makes verification possible without access.

This is not a technical convenience. It is an expression of the Gate doctrine: the pile data belongs to the community. The score is what can cross. The proof is the receipt of the crossing.

### Framework Decision

**Noir** is the chosen framework for prototyping range and aggregate proofs.

The proof wraps the AvalancheHealthScore and CriticalityScore computations. An external verifier can confirm that a score falls within a claimed range (e.g., "the AvalancheHealthScore is between 0.6 and 0.8") without seeing the cascade reach, spin alignment, or percolation data that produced it.

This is a range proof, not a reconstruction. The raw pile data does not travel.

### ZK-Enforced Role Separation

The most important ZK design intent in this system is the cryptographic encoding of the Grain/Pile role separation.

**Design intent:** Grain-add signatures and pile-read signatures should be keyed differently per cycle. The cryptographic structure should make it provable that the same identity cannot have issued both a grain-add signature and a pile-read signature within the same decision cycle.

This encodes the physics constraint at the proof layer, not just the policy layer. It moves role separation from a socially expected rule to a cryptographically enforced one. A future agent building the ZK circuit must implement this separation as a first-class constraint, not an optional safeguard.

The circuit does not need to identify who added grains or who read the pile. It only needs to prove that these were different identities within the cycle. The proof is about structural integrity, not surveillance.

---

## 8. XRPL Anchoring Model (Layer 5)

### What Gets Anchored

Layer 5 is the XRPL DID anchoring layer. Sandman outputs that have passed a full Codetry review — all three passes complete, the community has accepted or named the output — can be anchored on-chain via XRPL DID.

**The DID does not carry raw data.** It anchors the fact that a human-reviewed Codetry process occurred. The on-chain record is proof of process, not a copy of content.

This distinction is not incidental. It is the architectural expression of the Gate doctrine applied to on-chain systems: the raw pile data stays inside the Gate; the proof of the review process crosses.

### What the Anchor Contains

The anchored record holds:
- A hash of the Codetry review document
- A reference to the cycle and the community (community-controlled identifier, not a surveillance key)
- A timestamp of the review completion
- A DID reference to the reviewing steward(s)

The anchor is sufficient to verify that a review happened, when it happened, and which stewards attested to it. It is not sufficient to reconstruct the underlying data. That is by design.

### Self-Custody Rule

**No seed is stored server-side.** The steward signs client-side and submits. This is the same self-custody architecture used in the Learning Identity Architecture (see `the-learning-identity-architecture.md` (archive reference, not in public set)) and documented in the Decentralization Roadmap (see `decentralization-roadmap.md` (archive reference, not in public set)).

The server prepares the transaction. The steward signs it locally. The signed blob is submitted. The seed never travels.

### Verification: Three-Way Hash Compare

Verification of an anchored Codetry review uses a three-way hash compare:
1. **Document hash** — the hash of the Codetry review document held by the community
2. **DID anchor** — the hash recorded on the XRPL ledger
3. **Local record** — the hash stored in the Sandmen app's local record at the time of anchoring

All three must match. A mismatch in any direction names the discrepancy: document altered after anchoring, anchor tampered with, or local record drifted. The three-way structure means no single point can be quietly changed without the others raising the discrepancy.

---

## 9. What Human Judgment Cannot Be Replaced By

This is the non-negotiable list. No proof, no score, no ZK circuit, and no on-chain anchor replaces any of the following:

- **The Water pass.** No computation determines whether this output should be surfaced to this community at this moment. A practitioner makes that call.
- **Avalanche naming.** The statistical finding is a candidate. A human review names it. The community ratifies or declines. The physics model cannot declare an avalanche.
- **Re-contextualization timing.** A seasonal review schedule is a minimum floor. The community calls for re-contextualization when it needs it. A measurement team does not schedule it for the community.
- **Grain/Pile role assignment.** The ZK circuit enforces that the same key did not issue both grain-add and pile-read signatures. It does not assign the roles. Stewards assign roles. The circuit verifies the separation.
- **The Refused shelf.** The Gate's Refused shelf — concepts that cannot cross — is not computable. No score identifies what a community should refuse to have named or measured. That judgment belongs to the community's knowledge keepers and is exercised in real time.

These are the five places where human judgment is structurally irreplaceable, not just currently unimplemented.

---

## Cross-References

- `docs/codetry-etymology.md` — the founding definition; hurd/lime/water ingredient mapping first named here
- `the-sandman.md` (archive reference, not in public set) — the Sandman practitioner and the four pile-reading instruments; the Grain/Pile separation is rooted in the Sandman's role definition
- `the-earth-kit.md` (archive reference, not in public set) — Earth Kit practitioners as grain-adders; keeper chain; the Triad (prevention arm)
- `the-learning-identity-architecture.md` (archive reference, not in public set) — XRPL/DID self-custody three-table model; same anchoring architecture applied to learning records
- `decentralization-roadmap.md` (archive reference, not in public set) — system-wide decentralization map; XRPL client-side signing as a named sovereign component
- `docs/aquifer-sovereignty.md` — what the Aquifer refuses (no social-credit scoring, no mandatory reporting); the NAP as the named line
- `docs/the-gate.md` — the membrane doctrine; Refused shelf; what can and cannot cross the Gate
- `docs/zone5-rooms.md` — Zone 5 Codetry Atrium architecture; the community wells + QUBO/annealing matching layer that feeds the Lime pass

*Companion implementation file (forthcoming): `lib/zk-proofs/` — scaffolding for Noir circuit development.*
