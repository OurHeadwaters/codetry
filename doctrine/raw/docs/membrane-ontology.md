# Membrane Ontology — Canonical Doctrine

*Doctrine · Headwaters · August 2026*  
**Status:** Filed — operational architecture doctrine for continuity work across the care layer.

---

## The Core Image: Node as Interior + Membrane

In the conventional diagram, a node is a point. Edges connect points. The node and its relationships are drawn as separate objects.

This is the wrong picture for a living system.

A node in the Headwaters architecture is not a point with separate edges attached to it. It is one living unit: **interior + membrane**. The interior is sealed. The membrane is the surface through which relation and protection occur — simultaneously, as one act. You cannot have the node without both. Separating them is what produces the fiction of a blank, addressable entity that institutions can re-dress as needed.

The biological image is a cell. A cell is not a nucleus with a membrane bolted on. It is a unit of inside + skin. The skin is not decorative and not separate. It is what makes the interior possible, and it is how the interior participates in a larger system — through selective exchange, not open exposure.

This is the image that governs continuity work in the Headwaters system.

---

## The Everyday Translation: Skin / Tattoos / Clothes

Three vocabulary layers descend from the core image.

### Skin

The skin is the membrane itself. In the Headwaters system, this is Codetry — the Gate layer that a person builds over time: their Mappings (what they can be honestly addressed by), their Substitutions (what they allow to cross for a specific purpose), and their Refused shelf (what has no honest equivalent in outside vocabularies).

The skin holds the interior. It senses what approaches. It exchanges on terms it has set. It decides what may pass.

The skin is not visible from outside in the way a label is. It is inferred from its behavior: what it admits, what it holds, what it refuses, and what it marks.

### Tattoos

Tattoos are lived marks written into the membrane. They are not chosen decoration — they are the accumulated record of contact.

In the Headwaters system, the tattoo layer is:

- **Format signature history** — the ordered record of how a person's cognitive format has moved across sessions; which formats were dominant, when drift exceeded the review threshold, what the commitment hash was at each moment
- **Handoff chain** — which practitioners met this membrane, when, whether the handoff was accepted or expired, and what the orientation note was at the crossing
- **Drift trajectory** — the direction and magnitude of change across the format signature chain; not a score, but a shape over time

Tattoos are written by events, not by preferences. They accumulate in the direction of actual contact history. A practitioner who meets a person for the first time is not meeting a blank membrane — they are meeting a marked one. The tattoos are what the skin remembers and what it will recognize next.

Tattoos cannot be removed by re-labelling. This is their operational significance. A care transfer that does not read the tattoo layer is not a real transfer — it is a handoff to a blank diagram.

### Clothes

Clothes are decorative language: role titles, care-plan wording, interface labels, intake form category names. They are changeable. They are useful for institutional navigation. They are not the skin and not the tattoos.

The distinction between clothes and tattoos is the distinction between what a system assigns to a person and what the person's actual membrane has accumulated. Most institutional continuity tools manage the clothes. They re-dress the blank diagram with updated labels and call it a handoff.

This is the gap the membrane ontology names. A clothes-level handoff looks like information transfer. It is not. It omits the skin and the tattoos — which is to say, it omits everything that makes the next practitioner meeting real rather than approximate.

---

## The Operational Consequence

**Continuity work happens at the level of skin and tattoos.**

This means:

- A real handoff includes the format signature history (what formats were dominant, when drift was flagged, what the commitment hash was at the crossing moment)
- A real handoff includes the handoff chain (who carried this person before, what the orientation note said, whether the previous handoff was accepted or expired)
- A care worker picking up a new resident is not reading a profile — they are reading a membrane; their job is to orient to what the skin has accumulated, not to start fresh from a blank intake form

The clothes layer (role titles, care-plan wording) remains necessary for institutional communication. It is not what the care relationship operates on.

This is consistent with:

- **Double-spin closure** — the membrane cannot be reset by external relabelling; a second pass is required to actually alter the underlying state
- **Aquifer sealing** — the format signature hash is commitment-hash-locked; it cannot be silently revised
- **Format-signature drift** — drift trajectories are real events in the membrane, not scoring artifacts; the flaggedForReview marker is the membrane flagging itself, not an external audit
- **Path-dependent trust graph** — the Zone 3 trust layer accumulates signals based on actual crossing history; the membrane's trust state is a tattoo, not a credential

---

## The Marking Layer (System Implementation)

In the Headwaters data model:

**Interior** = the sealed Knowing Field sessions for this person: `format_signatures` rows where `onBehalfOf = residentCode`, ordered by `createdAt`. Each row is: sessionId, commitmentHash, formatType, commitmentKind, flaggedForReview, handoffId (if this session was linked to a handoff crossing). The interior is never re-exposed with raw scores or dwellStats — only the format shape and hash are available for continuity purposes.

**Tattoos** = the drift trajectory derived from the interior (dominant array per session, flaggedForReview markers, handoffId links), plus the full handoff chain from `care_handoffs` for this resident and facility — each handoff with its outcome (accepted / expired / pending), the names of the outgoing and accepting workers, and the context note.

**Summary** = sessionCount, firstSessionDate, currentDominant, flaggedCount, handoffCount — a compressed reading of the tattoo density, useful for practitioner orientation without full traversal.

The endpoint `GET /api/membrane-state/:residentCode` assembles and returns this reading. It is auth-gated and tenant-scoped.

---

## Doctrine Alignment

This doctrine does not introduce a new concept — it names the topological structure that was already implied by the existing instruments.

The format signature was always a tattoo; it was not called one.  
The handoff chain was always a marking; the contextNotes field was the clothes layer mistaken for the tattoos.  
The commitment hash was always the interior; the memo-style continuity note was the clothes layer covering it.

Naming the structure is what makes it operable. Practitioners can be oriented to skin and tattoos. Practitioners cannot be oriented to "the system keeps records somewhere." The membrane ontology gives the continuity layer a shape that a practitioner can hold.

---

*Companion files: `docs/the-gate.md`, `the-knowing-field.md` (archive reference, not in public set), `docs/the-aquifer.md`, `the-ethos-gate.md` (archive reference, not in public set)*  
*Operational endpoint: `GET /api/membrane-state/:residentCode` (see api-server routes)*
