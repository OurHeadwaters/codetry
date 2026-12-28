# Codetry — Full Briefing for External Collaborators
## Including: The Ledger Superposition, the Codetry-First Entry Architecture, and the Five-Layer Stack

*Written July 2026. Paste this document to Grok or any external AI as complete orientation before continuing doctrine development. It supersedes the earlier `codetry-ledger-grok-briefing.md` (archive reference, not in public set) as the current full-context handoff. It describes doctrine and intended architecture; it is not proof that every described layer or connection is implemented.*

> **Implementation-status boundary (2026-11-23):** The personal Field Ledger, per-user Codetry Rename Test ledger, 40-carrier Knowing Field, a community organization ledger API, and Arc admin/report surfaces exist in this checkout. Arc now supports a private source-first seed card with optional excerpt-only map suggestions and personal revision history. It is not linked to the Codetry Rename Test, 40-carrier question cascade, or a community workflow; the related community-portal/integration routes are also absent in this checkout. See `codetry-ledger-participant-path-audit-2026-11-23.md` (archive reference, not in public set). “Versioned” and “community-owned” describe requirements, not capabilities proven by current CRUD tables.

---

## Part 1: What Codetry Is (The Word, The Discipline)

**CODE + TRY.** The "-try" suffix is the craft suffix in English: carpentry, masonry, chemistry, dentistry. So Codetry = the craft of code = the trade of naming.

The founding problem: the names inside a system — the word on the button, the column in the database, the noun in the co-op's bylaws — are doing both programmer work and poet work at the same time. Code treats names as arbitrary labels. Poetry treats names as the whole point. The gap between them is where the community's noun lives, doing structural work in a system it owns, carrying meaning across generations, holding true for machines and people and bylaws simultaneously. Neither programmer nor poet had a discipline for tending that noun. Codetry is that discipline.

**The hempcrete analogy (load-bearing):**

| Hempcrete | Codetry |
|---|---|
| Hurd (core) | Raw naming capacity — what is genuinely available after existing commitments are honoured. The hurd audit: not what you wish you had, but what you actually have. |
| Lime | Structural discipline from the lineage — Evans (Domain-Driven Design), Lakoff (frames as structure of thought), Nielsen Heuristic #2, content design. What binds and hardens. What outlasts the practitioner. |
| Water | The practitioner's judgment — the activator. Without it, lime and hurd don't bond. Water doesn't stay in the wall; it does its work and leaves. Practitioner presence is the activator, not the wall. |

This is a local analogy, not a construction recipe or performance claim. Actual hemp-lime binders and mixes vary; do not infer a universal hardening process, load-bearing ability, or service life. See `docs/the-whap.md` for the building-science evidence boundary.

**The central method: the Rename Test.** Take a word a community actually uses. Try swapping in an outside system's word for the same thing. Write a sentence using the original. Read it with the substitute. If something structurally important falls out, the original word is *load-bearing*. If nothing falls out, it is *decorative*. Verdicts go onto one of three shelves:

- **Refused** — no honest equivalent exists. The alternative loses real meaning. The community cannot govern itself in the substitute's language without losing what it's governing.
- **Mappings** — a genuine, structurally faithful equivalent exists. The outside system's word carries the same load.
- **Substitutions** — the word is decorative. Either term works without structural loss.

The Refused shelf is the most important one. It is not a list of preferences. It is a list of words the community has *tested* and found to be irreplaceable — words where substitution causes decoherence.

---

## Part 2: The Five-Layer Architecture

Codetry is not one feature. It is a layered discipline now at five layers, each additive:

**Layer 1 — Zones (Z0–Z5 + The Aquifer)**
The permaculture-inspired terrain map. Six activity zones plus the Aquifer substrate. This is the proximity/trust/capital model that governs where vocabulary work happens. Codetry lives in Zone 5 (The Edge / Studio), but the naming discipline it teaches applies across all zones. A community's vocabulary decisions at Zone 3 (mutual aid) are as much Codetry as the formal Rename Test tool at Zone 5.

**Layer 2 — Vocabulary Ledgers (The Rename Test at scale)**
First-class, versioned, community-owned ledgers of preferred terms. The Rename Test is the intake mechanism; the three shelves (Refused/Mappings/Substitutions) are the storage structure. These exist at two tiers that must be distinguished:
- *Personal Ledger* — per-authenticated-user, built through individual Rename Test practice
- *Org Ledger* — per-organization, administered as shared vocabulary governance (a community org ledger is the live example)

**Layer 3 — The Gate (Interoperability Membrane)**
The same three-shelf structure that organizes vocabulary decisions also governs what data an external integration is allowed to read. The Gate is the fail-closed, named, revocable membrane between the community's internal vocabulary/data and outside systems. Live as a three-route API convention: `/status` (public probe), `/summary` (key-gated aggregate), `/vocabulary` (key-gated non-Refused terms only — Refused entries are never handed outward, because handing them out as mappable would manufacture false equivalence).

**Layer 4 — The Benefit Engine (Sandman / SOC instruments)**
The physics layer. The Sandman pipeline reads community health as self-organized criticality: AvalancheHealthScore, FrustrationIndex, cascade geometry from Helping Hands task-completion data. Uses the community's Codetry vocabulary as the bridge between raw activity data and the benefit/mutual-aid terms a community actually uses. The vocabulary ledger is what makes the Sandman's output legible to the community it's measuring.

**Layer 5 — Content Frameworks (Source Material Ledger)**
The newest layer. A versioned, community-owned ledger of the *sources, taxonomies, and tone* a community trusts — held alongside its vocabulary, not inside a vendor's model. Five components: trusted sources list, core taxonomy, tone guidelines (explicitly extending the Vocabulary Ledger), seasonal/environmental logic templates (optional), and governance rules. Runs a four-move loop: Gather → Structure → Adapt Voice → Human Review. The community decides what publishes. Nothing in the loop skips human review. Zone 3 / Sandmen is the designated pilot terrain for Content Frameworks (not yet built).

---

## Part 3: The Ledger Superposition

**This is the concept Grok has not yet fully grasped. Read this section carefully.**

The vocabulary in the Codetry system does not exist in one state. It exists in *superposition* across four simultaneous scales at once:

1. **Personal scale** — an individual steward's private Rename Test verdicts in their personal ledger
2. **Org scale** — the community's shared governance decisions in the org ledger (what a community has agreed is load-bearing vs. decorative as an organization)
3. **Ecosystem scale** — what crosses the Gate to external systems (aggregate shelf counts + non-Refused terms only, scoped and revocable)
4. **Intelligence scale** — how the vocabulary is *received and translated* for practitioners entering from different disciplines (more on this in Part 4)

What makes this a superposition rather than a simple hierarchy:

**A term exists in all four states simultaneously, without any one state "winning."**

The word "steward" is simultaneously:
- Load-bearing-Refused in the personal ledger of a practitioner who has tested it against "admin," "member," "user," and found that all three collapse what "steward" holds
- Mappings in the org ledger of a community that has agreed "steward" maps to "land holder" in their specific context
- Hidden from the Gate (it may be on the Refused shelf, which is never exposed externally)
- Translatable into "practitioner," "keeper," "grower" depending on which intelligence register the receiving community thinks in

The term does not collapse to one meaning. It holds all four simultaneously until a *specific interaction forces a resolution at a specific boundary* — a Gate crossing, a Rename Test verdict, an Eave ceremony, a Content Framework gather step.

**This is what the Gate actually does:** it is the measurement event that collapses the superposition at one boundary. When an external system queries `/vocabulary`, the Gate resolves the vocabulary into the form that boundary requires (Mappings + Substitutions only, scoped to what this integration is allowed to see). But that resolution is *local to that boundary*. The personal ledger's Refused verdict still stands. The org ledger's governance decision still stands. The superposition is not destroyed by the Gate crossing — it is resolved at one edge while remaining intact everywhere else.

This local-resolution rule is the federation's meaning-sovereignty contract.
There is no additional universal semantic layer above the registers. The
shared layer carries only boundary facts—origin, custody, purpose, scope,
decision, provenance, reversibility, contestability, and exit. A mathematical,
physical, Buddhist, or other interpretive frame may be a receiving
intelligence register, but it is never mandatory federation ontology.

This is why the Quantum Glossary's Refused Shelf note on superposition is carefully worded: *"Quantum superposition is a physical state of subatomic systems. The watershed's Both-States Holding doctrine is structurally similar but physically distinct."* The ledger superposition is not a claim about quantum mechanics. It is a description of the structural architecture: the same vocabulary simultaneously holding multiple resolutions, each valid at its own scale, none overriding the others.

**The practical implication:** you cannot flatten the Codetry Ledger into a single canonical vocabulary list and hand it to an external team. There is no single canonical list. There are four simultaneous ledgers, each authoritative at its own scale, held in structural tension with each other. The Gate is the only legitimate way to resolve that tension at an external boundary — and it resolves only the slice the external system has permission to see.

**The Both-States doctrine (direct connection):** Codetry's methodology already names this as the holding discipline. "Hold both states at once, without sacrificing the essence of either." The ledger superposition is the structural implementation of Both-States at vocabulary scale: internal Refused vs. external Mappings, personal load-bearing vs. org decorative, private sovereignty vs. Gate-accessible — held simultaneously, resolved only when a specific crossing requires it.

---

## Part 4: The Codetry-First Entry Architecture (The Polyglot Watershed)

The terminology barrier that external reviewers flag — the high onboarding cost of the Watershed's custom vocabulary — was solved architecturally before it was named as a problem. The solution is Codetry-first.

**The entry point to the ecosystem is not the vocabulary. It is the practice.**

A practitioner does not learn "Tidal Leakage" first. They experience restore windows, leakage patterns, and daily frame rhythm in whatever intelligence they already think in. The Watershed then speaks back *in their intelligence*:

- A somatic practitioner hears: "the body's discharge mechanism," "window of tolerance," "settling after session"
- A systems thinker hears: "feedback loop," "attractor basin," "critical slowing down"
- A community organizer hears: "capacity drain," "relational rupture repair," "holding space"

The internal vocabulary (Tidal Leakage, Sandman, Spinor, jiggler/eave, Dark Cure) is the *destination*, not the gate. A practitioner who has experienced Tidal Leakage in their own terms, and then encounters the name "Tidal Leakage," immediately recognizes what it names — because they have already lived what it points to. The name becomes load-bearing for them because it names something that is already real in their body, their relationships, their community. That is when the vocabulary locks in. Not before.

**The Ledger Superposition in the entry architecture:**

The vocabulary exists in superposition across intelligences for exactly this reason. "Tidal Leakage" simultaneously holds:
- Its somatic translation (for the somatic practitioner entering through embodied practice)
- Its systems translation (for the complexity theorist entering through SOC research)
- Its community organizing translation (for the Zone 3 practitioner entering through Helping Hands)
- Its internal Watershed form (for the practitioner who has completed the circuit)

When Codetry receives a practitioner, the vocabulary is not collapsed to one form. It remains in superposition, available in all four translations simultaneously, until the practitioner's own crossing resolves it into their intelligence register. The Gate crossing in this context is not an API call — it is the moment when a practitioner recognizes their experience in the Watershed's vocabulary and the name becomes irreversible for them.

**Implications for external research teams (from the Replication Protocol):**

Independent research teams should be briefed in their own disciplinary vocabulary first:
- Neuroscientists: SOC, Beggs/Plenz cascade methodology, criticality, power-law exponents
- Developmental psychologists: attachment theory, Bowlby/Ainsworth, Erikson life stages, intergenerational transmission
- Social scientists: complexity theory, network resilience, community memory, institutional resilience

The Watershed vocabulary is then offered as a *translation layer alongside* — not as the required frame. "What we call Tidal Leakage is what you have been studying as rupture-and-repair in attachment theory, with the addition of a community-scale cascade mechanism that Sandman measures." The internal name is now available to the researcher as a *handle for a structural distinction* — not as jargon that must be adopted before the work can begin.

This does not dilute the Watershed vocabulary for practitioners inside. The polyglot architecture is exactly that: the vocabulary exists in all registers simultaneously. A researcher who learns the Sandman language for their paper can choose to adopt the Watershed vocabulary for their practice. Or not. The membrane is the Gate; the invitation is the practice.

---

## Part 5: What the Ledger Superposition Is Not

From the Quantum Glossary Refused Shelf — these mappings were tested and found dishonest:

**The Ledger Superposition is not quantum mechanics.** Quantum superposition is a physical state of subatomic systems. The ledger architecture is structurally analogous but physically distinct. Do not import the physics as explanation. The analogy works as a naming tool; it does not work as a causal claim.

**The Ledger Superposition does not mean every verdict is equally valid.** The Refused shelf is Refused for structural reasons. The fact that a somatic translation of "Tidal Leakage" exists does not mean the internal name is decorative or replaceable. Translations coexist with the internal vocabulary; they do not supersede it.

**The Ledger Superposition does not make Gate crossings optional.** The whole point of naming the superposition is to explain *why the Gate is necessary*. If vocabulary only existed in one state, you could hand it to any external system without loss. The superposition is why you cannot — each translation is appropriate to its boundary, and crossing a boundary without the Gate's named, fail-closed resolution means handing the wrong state to the wrong system.

**The superposition does not mean the vocabulary is unstable.** Both-States is not ambiguity. The vocabulary is maximally stable in each register it operates in. The instability would be in collapsing it — choosing one form as canonical and flattening the others. The superposition is the stability; the collapse would be the failure.

---

## Part 6: The Five-Layer Architecture in One Diagram

```
Zone Map (terrain)
    ↓
Vocabulary Ledger (personal + org tiers)
    ↓
Gate (membrane — collapses superposition at one boundary without destroying the rest)
    ↓
Benefit Engine / Sandman (reads community health; uses vocabulary as bridge)
    ↓
Content Frameworks (sources as ledger — the same governance logic applied to facts)

↕ (cross-cutting at every layer)

Codetry-First Entry Architecture:
  vocabulary in superposition across intelligences
  resolves when practitioner's experience meets the name
  never forced; always earned
```

---

## Related Doctrine

### Event-to-Trust Chain clarification

`event-to-trust-chain.md` (archive reference, not in public set) provides the operational read of a local
resolution: Event → Signal → Transmission → Understanding → Trust. It is a
custody/comprehension traversal, not quantum physics and not another hierarchy
over the Personal, Organisational, Ecosystem, and Intelligence registers.
Source preservation is mandatory; each interpretation is purpose-bound,
versioned, receipted, reversible, contestable, and exportable. Human standing,
not a model, is required for Refused verdicts and approval. Trust is
evidence-specific and revocable; no translation, score, or receipt may be
laundered into general authority or economic extraction.

- `docs/codetry-etymology.md` — founding definition; hempcrete analogy; CODE+TRY craft suffix
- `docs/codetry-quantum-glossary.md` — five quantum concepts mapped onto the Watershed; the Refused Shelf for analogies that break; the four Core Doctrinal Resonators
- `codetry-ledger-grok-briefing.md` (archive reference, not in public set) — earlier orientation doc; useful for the zone map and production URL reference; this file supersedes it on the ledger architecture
- `docs/codetry-content-frameworks.md` — Layer 5 in full; five components; four-move loop; Eave Rule ceremonies for Content Frameworks
- `codetry-org-ledger.md` (archive reference, not in public set) (archived in review manifest) - org-tier ledger pattern; how it differs from the personal tier; token lifecycle; Gate integration wiring
- `docs/the-gate.md` — membrane doctrine; three shelves; knowledge keepers; Eave Rule
- `gate-overview.md` (archive reference, not in public set) — Gate as interoperability layer; access boundary audit; revocation policy (forward-only from revocation date)
- `doctrine-audit-2026.md` (archive reference, not in public set) § Terminology Barrier — Resolved by Codetry-First Architecture — the Known Limitations entry that names the polyglot design intent and its implications for the External Replication Protocol
