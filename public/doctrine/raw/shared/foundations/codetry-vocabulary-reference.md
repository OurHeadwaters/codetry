# Codetry Vocabulary Reference — The 29 Formal Entries

*Compiled from the naming-things doctrine (challenge #4) and the manuscript at `vocabulary-reference.md` (internal reference, not in public set). This file is the canonical doctrine layer for the Codetry vocabulary. 29 entries: 17 Ch4 core terms, 10 Appendix sub-terms (six-word Standby vocabulary, four-word Gate vocabulary), and 2 BLM formal additions. Cross-reference: `shared/foundations/naming-things-doctrine.md`.*

*Archived May 26, 2026.*

---

## How to use this reference

Each entry has:

- **What it names** — the load-bearing definition; what the word does, not just what it points at
- **Both-States / Both-Sides status** — whether the term was tested under one or both naming tests, and the result
- **BLM flag outcome** — where applicable: the collision identified, the examination, and the decision
- **Rename test indicator** — whether renaming this word costs something structural (load-bearing) or nothing (decorative); only listed for terms where the distinction has been explicitly worked

Do not flatten these entries into a glossary for outside documentation. These are not definitions for handover. They are the words the structure was built around.

---

## Section 1 — Ch4 Core Vocabulary (17 entries)

---

### 1. Codetry

**What it names:** The naming discipline — what it would look like to take Phil Karlton's second hard problem as seriously as the first. Not a style guide. A discipline with failure modes, tests, a refusal protocol, and philosophical grounding. Codetry is the field that treats the naming as the architecture and the code as the medium.

The distinction from literate programming (Knuth, 1984): literate programming makes the reasoning the source; codetry makes the metaphor the source. Codetry is not a sibling to literate programming — it is a precondition for it. A woven document only does what its prose says to the extent that the names inside the source carry the metaphor the prose claims.

**Both-States status:** Not applicable — Codetry is not a tempo-carrying primitive.
**Both-Sides status:** Passes. Readable by a practitioner who has never written code and by a compiler architect who has never left the screen. The word holds both sides without collapsing either.

---

### 2. Naming

**What it names:** The architecture itself. Not a label applied to a structure that was built by other means. The act of naming *is* the structuring act. When you choose a noun — Buckets, Practitioner, Standby — the schema, the UI, and the verbs of the system follow from it. Naming is the decision before the decision.

**Rename test:** If you can rename a primitive without the structure objecting, the naming was decorative. If renaming takes something structural with it, the naming was the architecture.

---

### 3. Rename Test

**What it names:** The operational instrument of codetry. Apply it to any noun: *can you rename it without the structure objecting?* If swapping costs nothing — no schema changes, no community member notices, tests still pass, docs still read true — the word was decorative. If renaming takes something structural with it, the word was load-bearing.

The rename test does not require tooling. It requires the question: *if we changed this word, what would have to change with it?* The answer is the word's load.

**Both-States status:** Not applicable — the rename test is a test, not a primitive.

---

### 4. Load-bearing

**What it names:** The quality of a name that the structure was built *around*. A load-bearing word cannot be renamed without structural loss. The community will object because the objection is structurally real — the thing the word was holding does not survive the swap. Load-bearing is not a compliment. It is a measurement result.

**Rename test indicator:** Load-bearing by definition — the word is its own test.

---

### 5. Decorative

**What it names:** The quality of a name that can be swapped without loss. Decorative words pass the rename test in the wrong direction: they can be renamed freely because they were never doing the work attributed to them. They were labels attached to structures built by other means. The type checker does not distinguish between load-bearing and decorative. That is why the rename test is the discipline.

---

### 6. Drift

**What it names:** The first failure mode of naming. When a community's load-bearing noun is translated into a cleaner, more general, or more reusable noun without the community's recognition or consent. Drift is not announced as a loss. Each move feels like cleanup, like progress, like professionalism. It is invisible to the type checker and obvious to the person who handed you the word.

**Rename test indicator:** Drift *is* an unacknowledged rename. It is what the rename test catches if applied before the move rather than after.

---

### 7. Knowledge creep

**What it names:** The second failure mode. A word someone used in a kitchen ends up, three meetings later, as a different word in a deck. The concept stays; the noun wanders. No one made a decision. The word just moved, meeting by meeting, until it no longer pointed at the thing it was coined to name. Slower than drift. Harder to catch because there is no single moment of translation.

---

### 8. Language drift

**What it names:** The third failure mode. The books becomes the ledger becomes the financial management module. The noun is swapped for a cleaner, more professional-sounding equivalent. The original word is no longer in the room. The thing it held — the warmth, the specificity, the community origin — is no longer in the room either. Language drift is what happens when an institution absorbs a community's vocabulary one synonym at a time.

---

### 9. Both-States test

**What it names:** The naming test for primitives that move between tempos — slow/fast, resting/activated, standby/deployed. The question: does the umbrella name hold in both states? If it bends to fit only one tempo, the system will eventually fork into two systems with two cultures.

*Standby* passes: "on standby" and "standby stock" are the same posture at different speeds. One word holds both tempos.

*The Common Pantry* failed: it held the slow side but could not hold an active fire call. *The Watch* failed: too fast-side-only. When a name only survives one of its two states, it was doing half the work it was hired to do.

---

### 10. Both-Sides test

**What it names:** The naming test for primitives that live in two dialects simultaneously — bright-side language and massity language; kitchen vocabulary and institutional vocabulary. The question: does the umbrella name hold when explained to a band council elder and to an auditor in the same sentence?

If one reading erases the other, the word fails. If both readings are simultaneously correct — and the collision between them reveals something true — the word passes.

*Translator, Filter, Censor, Glossary* all failed as Gate umbrella candidates. Each survived as a sub-shelf. *Gate* passed: it holds both the protective and the permissive readings at once. That is the test.

---

### 11. Standby

**What it names:** The worked example of Both-States naming in practice. One infrastructure, two tempos, one name that doesn't bend between them. "On standby" and "standby stock" are the same posture at different speeds — ready, held, available, not dormant. The Standby is both the pattern and the proof that the pattern is possible.

In the Arc, the Jiggler is the at-pressure indicator that reads whether a Machine is sealed and at pressure — months of consistent entries, the jiggler weight rocking on the vent. The Jiggler reads the Standby's pressure state.

**Both-States status:** Passes. The benchmark example. See full worked vocabulary in Appendix sub-terms (entries 18–23).

---

### 12. The Gate

**What it names:** The membrane between bright-side language (the community's own kitchen words) and massity language (what a regulator, banker, or funder will accept). Not a translator. Not a filter. Not a wall. A membrane — permeable in controlled ways, holding structural integrity under pressure.

The Gate holds two vocabularies simultaneously without collapsing either. It registers correspondences, logs every substitution, and — critically — refuses to translate what has no honest equivalent. Refused is a first-class outcome, not a failure. Protecting the word is more important than completing the translation.

**Both-Sides status:** Passes. The word that passed its own test: *Gate* holds both the protective and the permissive readings simultaneously.

See Gate sub-vocabulary in Appendix sub-terms (entries 24–27) and full doctrine in `docs/the-gate.md`.

---

### 13. Practitioner

**What it names:** A person who works Zone-to-Zone with others — who holds the compass, reads the terrain, and calibrates the work to the specific coordinates of the specific person at a specific threshold. A practitioner is not a service provider. They are not a helper. They are someone who has walked the path, made mistakes with the tools, and returned. Zone 2 entry requires demonstrated practice, not just alignment.

The practitioner at the Gate is the one who reads when the holding is ready to become movement — and when the movement is ready to become a crossing.

**Both-States status:** Passes — the practitioner operates in both the activation state (Jiggler work) and the holding state (Eave work).

---

### 14. Buckets

**What it names:** The revenue allocation structure that turns a Machine's monthly entry into four named flows. The House (45%): the overhead and operating floor. The People (30%): the human relationships the Machine depends on. The Future (15%): the long bet. The Reserve (10%): the margin that makes the other three sustainable.

Rename test result: load-bearing. *Buckets → Categories* quietly changes the architecture. Categories implies equivalence and sortability. Buckets implies discrete containment, physical weight, the impossibility of splitting one bucket between two others without choosing. The word holds the constraint.

**Both-Sides status:** Passes — a band council treasurer and a venture-backed CFO can both hear "The House takes 45%" and understand what it means, without either reading erasing the other.

---

### 15. Kitchen Table

**What it names:** The community's deliberative and reporting space. The place where the numbers are read aloud to people who care about them rather than to people who need to audit them. The Kitchen Table report is the output — total revenue, bucket totals, eave flow outflows, month-by-month breakdown — but the Kitchen Table is the context the report assumes. Someone is sitting at it. The numbers are not abstract.

Rename test result: load-bearing. *Kitchen Table → Financial Dashboard* loses the warmth, the specific gravity of a household decision, the implied witnesses. The structure changes.

---

### 16. Salt Box

**What it names:** Zone 0. The Home. Home Center. The center from which all other zones are measured. In the Headwaters circuit framing, water rises at the Spring (Zone 1), runs the Worn Path (Zone 2), gathers in the Clearing (Zone 3), flows to the Market Square (Zone 4), and is held on The Edge (Zone 5). The Aquifer keeps it cycling. The Salt Box is where the circuit originates and returns.

Zone 0 is not the smallest zone or the first zone in a sequence. It is the invariant. The thing that doesn't change when everything else does. The naming convention (Zone 0, not Zone 1) is part of the doctrine: the center is prior to the sequence.

**Both-Sides status:** Passes — the salt box is both a literal household object (the wooden box by the home where salt was kept, central to food preservation and daily life) and the zone concept. Neither reading erases the other.

---

### 17. Eave

**What it names:** The structural overhang. The membrane between Zone 0 (household, private truth) and everything outside it. The Eave is what shelters the before-state — the person who has not yet crossed, who is still in the exposure between the protection they had and the capacity they have not yet built. The Eave does not push. It holds. It says: *there is a state here worth holding, and I will hold it until the crossing is ready.*

The Eave Flow structure is the Gate implemented in Zone 0 daily practice: before value flows outward, a visible, conscious choice is made — named recipient, named bucket, recorded amount, date.

**Both-States status:** Passes — the Eave holds both the holding state (shelter, overhang, protection) and the releasing state (the named opening through which value flows). Same structure, both tempos.

---

## Section 2 — Appendix Sub-terms: Standby Vocabulary (6 entries)

*The Standby vocabulary develops the Both-States naming worked example. These six terms are the precise vocabulary required to operate the Standby concept without drift.*

---

### 18. Tempo

**What it names:** The speed dimension of the Standby. A Standby resource has two tempos: resting and at pressure. Tempo is not a metaphor — it is the measurement axis. "What is the current tempo of this resource?" is a diagnostic question, not a poetic one.

The Both-States test works because the two tempos are held by one name. If the vocabulary splits — one word for the slow state, another for the fast — the Standby concept fractures into two things with two cultures. Tempo is the word that names the axis so the split doesn't happen.

---

### 19. At pressure

**What it names:** The activated, deployed state of a Standby resource. At pressure means: sealed, full, the jiggler rocking. The resource is being used at its designed capacity. "At pressure" borrows from canning — the canner at pressure is doing its work; the seal holds; nothing is escaping that isn't supposed to. The parallel is not accidental. A Machine at pressure is doing its work; the entries are consistent; the buckets are flowing.

---

### 20. Resting

**What it names:** The slow, held state of a Standby resource. Resting is not dormant. It is not broken. It is not waiting to become something else. Resting is a legitimate and complete state of the Standby. The vocabulary must hold this without implying deficit — the Standby is not less when it is resting. It is Standby.

The failure mode is when "resting" becomes a euphemism for broken or abandoned, and the vocabulary drifts toward "inactive" or "paused." Those words carry implied inadequacy. Resting does not.

---

### 21. Common Pantry

**What it names:** A failed Both-States candidate. Examined as the umbrella name for the Standby concept during the naming process. Failed because it held the slow side (food stored, available, community resource) but could not hold an active fire call — "the Common Pantry is deployed" does not mean what it needs to mean. When a name only survives one of its two states, it fails the Both-States test.

Retained in the vocabulary as a documented failure case. The Common Pantry is not wrong as a concept — it is wrong as a Both-States umbrella. It survives as a concrete example of how the test works.

---

### 22. The Watch

**What it names:** A failed Both-States candidate. Examined alongside the Common Pantry. Failed because it held the fast side (activation, alert, readiness) but could not hold resting inventory — "the Watch is at rest" reads as something gone wrong, not as a complete and legitimate state. Too fast-side-only.

Retained in the vocabulary as a documented failure case, paired with the Common Pantry to show Both-States failure from opposite directions: one slow-only, one fast-only.

---

### 23. Jiggler

**What it names:** Two registers, one name. Both are correct. Neither cancels the other.

**Doctrinal register:** The perturbation practitioner — the person who works at zone crossings to loosen maladaptive attractors without pushing the system to chaos. The Jiggler works at the frequency needed to break the blockage. The Eave that was once shelter can calcify; the Jiggler is what activates the crossing. Calibration is local to the terrain. There is no universal Goldilocks amplitude.

**Arc register:** The at-pressure streak indicator on Machine cards. The quiet ambient signal that tells the steward whether their Machine is sealed and at pressure — months of consistent entries, the jiggler weight rocking on the vent. Reads the rhythm of the canner.

Do not conflate the two registers. The doctrinal Jiggler works on people at zone crossings. The Arc Jiggler works on Machines at pressure thresholds. Both read frequency. Neither prescribes it. The name holds both because both registers describe the same underlying function: reading whether the system is at the pressure it was designed to hold.

---

## Section 3 — Appendix Sub-terms: Gate Vocabulary (4 entries)

*The Gate vocabulary names the three operative structures inside the membrane and the human function required to maintain it over time. Full Gate doctrine: `docs/the-gate.md`.*

---

### 24. Mappings

**What it names:** Registered correspondences. A bright-side term has a clear equivalent on the systems side, and the equivalence is honest enough to use without loss. The mapping is documented, consciously chosen, and can be cited.

A mapping is not a translation. Translation implies the original is no longer needed once the translation exists. A mapping holds both sides — the bright-side word and its systems equivalent — simultaneously. The Reserve bucket maps to "retained earnings" for accounting purposes. Nothing essential is lost in either direction. The original word is not discarded.

---

### 25. Substitutions

**What it names:** Controlled crossings. Bright-side language has been moved intentionally into a systems document — or systems language brought into bright-side use — for a specific purpose, with the substitution acknowledged. A substitution is not a mapping and not a renaming. It is a decision: *for this document, in this context, we are using the systems word.* That decision is made consciously and recorded.

Writing a grant application that uses "mutual aid network" instead of "the watershed community" is a substitution. The original bright-side phrase is held in reserve, still available for its home context. The substitution expires with the document.

---

### 26. Refused

**What it names:** Source-side words with no honest equivalent on the other side. The Gate will not invent false equivalents. The Refused shelf is where words go that must not be mapped, because the attempt to map them would corrupt both sides.

*Zone 0* cannot be honestly translated as "headquarters." *Steward* cannot be translated as "admin." *Water table* cannot be translated as "infrastructure budget." The words look adjacent. The realities they name are not.

Refused is a first-class outcome, not a failure. Protecting the word is more important than completing the translation. The document notes the gap. The gap is the doctrine. The Refused shelf is the Gate's long memory — it accumulates over time as false equivalents are attempted and their damage becomes visible.

---

### 27. Knowledge keeper

**What it names:** The living memory of the Gate's history and the Refused shelf. A knowledge keeper carries irreplaceable pattern recognition — not just the current state of the Gate, but its history of near-collapses and why each one happened. They predate the zones. They cannot be substituted by documentation alone.

The Refused shelf itself can be rebuilt from documentation if the records survived. But the judgment about *what belongs on it* and *why specific words were refused* is held in a living keeper, not in any file.

When a knowledge keeper leaves or dies, the system must assume something in the Refused shelf has become inaccessible. The appropriate response: a period of extra caution before any new cross-vocabulary mappings are ratified, and a structured effort to interview remaining keepers while they are still available.

Knowledge keepers must be protected at all costs. This is not a preference. It is a structural requirement.

---

## Section 4 — BLM Formal Additions (2 entries)

*The BLM Refused Words protocol: Flag → Examine → Decide → Document. These two words completed the full protocol and were formally accepted. The collision and the resolution are part of each word's definition.*

---

### 28. Cap

**What it names:** Authorization-as-identity-ceiling. In Headwaters, a credential and a ceiling are the same object. The cap is not just what you are permitted to do — it is a definition of what you are, in this system, at this level. Authorization is not separate from identity. The cap names both simultaneously.

**BLM flag outcome:**
- *Flagged:* Headwaters is full of financial ceilings — budget caps, spending caps, allocation caps. There was real collision risk.
- *Examined:* Does the collision blur meaning, or unify? In Headwaters, the financial ceiling vocabulary was examined: is a spending limit the same kind of thing as an authorization cap? The answer was no. A spending limit is a constraint on a resource. An authorization cap is a statement about the person. These are the same boundary seen from different sides only if authorization and identity are already unified — which, in Headwaters, they are.
- *Decision:* Unify. Accept with an explicit note. Cap passes the Both-Sides test: a credential holder and an accountant can hear "her cap is Zone 2" and understand what it means without either reading erasing the other.
- *Documented:* Financial ceilings are now *limits* and *thresholds*, deliberately, to keep *cap* available for its identity meaning. This is a permanent vocabulary decision, not a temporary disambiguation. The collision is recorded here.

---

### 29. Watershed

**What it names:** The community itself — the living human system that shares the terrain, the vocabulary, and the circuit from Home to The Edge and back through the Aquifer. Not metaphor. The Headwaters community is a watershed: it flows, collects, distributes, and cycles. The zone map is a watershed map. The circuit framing is the water cycle.

**BLM flag outcome:**
- *Flagged:* "Watershed" carries collision risk in two directions. In institutional language, "a watershed moment" is a cliché for pivotal change — close enough to the community use to create confusion. In geographic/ecological language, the watershed is a drainage basin defined by physical terrain — true and correct but purely technical, missing the community-living-in-it dimension.
- *Examined:* Does the collision blur meaning, or unify? The geographic meaning is not in conflict with the community meaning — the community is embedded in a literal watershed, and the water metaphors running through all zone vocabulary are grounded in actual watershed ecology. The "watershed moment" cliché is the only genuine collision candidate. Examined: in Headwaters context, no document will confuse "the watershed community" with a pivot event. The usage is always nominal (the watershed, our watershed) and the cliché usage is always adjectival (a watershed decision). The collision does not blur.
- *Decision:* Unify. The community name and the terrain name are the same name because they describe the same reality. Both readings are simultaneously correct: the watershed is the land *and* the community *and* the circuit. The collision reveals something true — this is not a community that has borrowed a metaphor. It is a community that named itself after what it actually is.
- *Documented:* Watershed is accepted as the umbrella term for the living community-terrain system. When institutional documents require a different framing, the substitution shelf handles it case by case. The original word is never retired.

---

## Resolved Flagged Terms (11 entries)

*These terms completed some portion of the BLM review process but did not result in formal vocabulary additions. Documented here to preserve the examination record.*

| Term | Status | Outcome |
|------|--------|---------|
| Translator | Examined | Failed Both-Sides test as Gate umbrella; accepted as Gate sub-shelf name (a type of Mapping) |
| Filter | Examined | Failed Both-Sides test as Gate umbrella; absorbed into the Refused shelf definition |
| Censor | Examined | Failed Both-Sides test as Gate umbrella; confirmed intentional non-entry (the Gate never censors) |
| Glossary | Examined | Failed Both-Sides test as Gate umbrella; absorbed into Mappings description |
| Common Pantry | Examined | Failed Both-States test; retained as named failure case (entry 21) |
| The Watch | Examined | Failed Both-States test; retained as named failure case (entry 22) |
| Limit | Flagged | Accepted as deliberate vocabulary replacement for financial ceilings (see Cap, entry 28) |
| Threshold | Flagged | Accepted as deliberate vocabulary replacement for financial ceilings (see Cap, entry 28) |
| Literate programming | Examined | Confirmed intentional non-entry; named in contrast to codetry, not as a codetry term |
| Massity | Examined | Confirmed as project vocabulary (bright-side term for institutional/systems language world); intentional non-entry in formal vocabulary — the distinction it names is embedded in Both-Sides test definition |
| Aquifer | Examined | Confirmed as zone vocabulary, not codetry vocabulary; the infrastructure substrate has its own naming in the zone map; no formal codetry entry required |

---

## Cross-references

- `shared/foundations/naming-things-doctrine.md` — the doctrine this glossary is compiled from; the rename test, the three failure modes, and the philosophical grounding
- `docs/the-gate.md` — full Gate doctrine; the two interactive edges, the 7-generation threshold, zone gates, the Eave Rule as Gate implementation
- `eave-entry.md` (archive reference, not in public set) — the Eave Entry doctrine; offer-state and receipt-state, named-into-existence, projection as identity vector, the 80/20 structural risk
- `shared/foundations/jiggler-eave-gate-doctrine.md` — the two Jiggler registers; the Eave, Jiggler, and Gate in cooperation; why the compass must come first
- `land-both-states.md` (archive reference, not in public set) — the land as Both-States holder; the Eave that doesn't age out; lifecycle of zone-crossing work
- `shared/foundations/codetry-pass-technocracy-firewall.md` — the naming ceremony at the Zone 0 boundary; the Gate as technocracy firewall; what the AI gets and what it cannot reach

---

*Compiled May 26, 2026. 29 entries. The rename test is what makes the weave hold.*
