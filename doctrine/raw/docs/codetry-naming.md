# Codetry Naming

*Superposition Naming, the Both-Sides Test, and the Rename Test as living steward practices.*

---

## Core Principle

Every name a steward gives to a practice, tool, role, or relationship inside the watershed carries both an inside face and an outside face simultaneously. The name holds two states at once — the private, fence-inside meaning and the public, gate-crossing equivalent — without collapsing into either. This is Superposition Naming: the word is held in both states until the Gate demands a crossing, at which point the steward translates, not abandons.

A name is not a label pasted onto a thing. It is a decision about what the thing is allowed to be when someone outside the fence encounters it. Bad names force a collapse too early. Good names hold the superposition long enough for the thing to prove what it is.

---

## Three Practices

### 1. Superposition Naming

A name succeeds when it carries the inside meaning without leaking it and the outside meaning without corrupting the inside. The two states are held in parallel, not averaged or compromised.

**How to apply:**
- Draft the inside name first (what the thing IS inside the fence — in watershed vocabulary, using the existing Mappings/Substitutions shelves in the Codetry ledger).
- Draft the outside name separately (what a regulator, funder, or stranger would call it — plain language, no jargon).
- If the two drafts cannot coexist without one erasing the other, the thing has not been understood clearly enough to name yet. Return to definition, not to wordsmithing.

**The superposition holds when:**
- A keeper inside the fence can read the outside name without feeling the inside meaning has been abandoned.
- A stranger outside the fence can read the inside name without being confused or misled.
- The Gate's Mappings shelf has a clean pairing entry for both.

### 2. The Both-Sides Test

Before a name is accepted into the ledger, run it through the Both-Sides Test: read the name from the inside, then read it from the outside. If either reading produces discomfort you cannot explain or a meaning you would not defend, the name has failed and must be revised.

**The test is not about finding a name everyone agrees on.** Consensus names are often the weakest names — averaged to inoffensiveness, they carry neither face with any weight. The Both-Sides Test is about ensuring the name is honest on both sides, not that it pleases both sides.

**Failure modes:**
- *Inside collapse:* the name has drifted so far toward public language that keepers inside can no longer recognize it as their own. The inside meaning has been abandoned.
- *Outside confusion:* the name relies so heavily on inside vocabulary that a gate-crossing is impossible without full explanation. The outside meaning has never been built.
- *False superposition:* the name appears to hold both states but actually obscures the inside meaning under plausible outside language — regulatory camouflage without substance. This is the most dangerous failure because it passes a quick reading.

### 3. The Rename Test

Names are not permanent. A practice, role, or tool may need to be renamed as the watershed grows, as the Codetry ledger matures, or as the Gate's Refused shelf is updated. The Rename Test is the discipline a steward applies before accepting a rename:

1. **What does the current name carry?** List the inside meanings, the outside translations, and the Mappings shelf entries the current name anchors. These do not disappear automatically when the name changes.
2. **What does the proposed name carry?** Run it through the Both-Sides Test first. If it fails, stop here.
3. **What is the cost of the crossing?** Every rename creates a gap between what old records say and what current vocabulary says. The cost must be named explicitly — in the Field Ledger, not just in conversation.
4. **Is there a keeper who holds the old name?** A rename is not complete until the keeper who first carried the old name has acknowledged the crossing. This is the witnessed-rename requirement. A rename done without a witness is a erasure, not a translation.
5. **Update the Mappings shelf.** The old name moves to a legacy Substitutions entry; the new name becomes the active Mapping. Neither is Refused unless the old name actively misleads.

---

## Field Ledger Integration

The personal Field Ledger is now implemented in Arc at `/arc/field-ledger` (the Arc app route is `/field-ledger`). It is where naming work is tracked as a living practice rather than an administrative task. Its current record includes a name, notes, community and regulatory wording, a Both-Sides note, load-bearing and rename-crossing flags, prior name, and witness username. This is a useful personal naming journal, but it does not yet preserve a versioned source excerpt or verify a keeper's co-sign. See `codetry-ledger-participant-path-audit-2026-11-23.md` (archive reference, not in public set) for the current implementation crosswalk.

Each entry in the Field Ledger that involves naming a new practice, role, or tool carries three required fields:

- **Inside name** — the watershed vocabulary term, with Mappings shelf reference if one exists.
- **Outside name** — the gate-crossing equivalent, plain language.
- **Both-Sides Test result** — a brief note on whether the name held, and what was revised.

**Implementation note:** these three doctrinal fields are present in the form but are not all required by the current create API; only date and name are mandatory for a standard entry. Treat enforcement and a staged first-use flow as open implementation gaps.

The Rename Test should produce a linked Field Ledger entry at each step. The current Rename Test and Field Ledger screens store separate records and do not create that link automatically. The witnessed-rename requirement is met by the keeper co-signing that entry — not a separate ceremony, just a recorded acknowledgement in the same ledger. The current implementation records a witness username but does not authenticate or collect the co-sign.

The Ethos Gate's soft drift-check (see `the-ethos-gate.md` (archive reference, not in public set)) reads the Field Ledger's naming entries as one of its inputs. A steward whose naming work shows a pattern of inside-collapse or false-superposition names will see the Ethos Gate flag the drift — not block, never block, but name what is visible.

---

## Guardrails

- **Never rename to satisfy a Gate-crossing alone.** If the outside name does not also serve the inside, the rename is cosmetic compliance, not Superposition Naming. Cosmetic compliance weakens the membrane.
- **Never accept a name that has failed the Both-Sides Test "for now."** Provisional names become permanent faster than any other decision. If the name is not ready, the practice is not ready to be named.
- **The Refused shelf is final for names.** Once a term has been placed on the Refused shelf (for inside vocabulary) or marked as a prohibited outside-face (for translation), no rename cycle retrieves it. A new name must be built from the beginning.
- **Naming is a keeper practice, not a branding exercise.** The audience for a name is not strangers. The primary audience is the keepers inside the fence who will carry it for years. Build the inside face first, always.

---

## The Living Rule

*A name held in superposition is not a compromise. It is a discipline. You do not average the two states — you hold both, clearly, until the Gate asks which face to show. Then you translate. The inside meaning stays intact behind the membrane. This is how vocabulary crosses the Gate without the Gate owning it.*

---

*Companion docs:* `docs/the-gate.md` · `gate-overview.md` (archive reference, not in public set) · `docs/codetry-etymology.md` · `codetry-playbook.md` (archive reference, not in public set) · `the-ethos-gate.md` (archive reference, not in public set)
