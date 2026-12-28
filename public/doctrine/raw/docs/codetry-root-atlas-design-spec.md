# Codetry Root Atlas — Portable Design Specification

**Status:** Design specification for a future local-Aquifer implementation.  
**Implementation:** Not built as an integrated Root Atlas. This document is intended to travel to the separate all-doctrine assistant repository after that repository is inspected.

## Purpose

The Root Atlas gives an application builder a sourced starting point for naming a tool, relationship, or process. It organizes physical references and mathematical or social models so the builder does not have to invent the whole conceptual ground from scratch.

It is not an exhaustive map of reality, a universal dictionary, or a new authority over a person's meaning. It is a versioned collection of useful reference roots. Each node or community may adopt, adapt, add to, or refuse them.

The design is **Morpho-Root-inspired**, not a claim that this repository implements the Morpho-Root theory described in external research. The first practical implementation can be a structured source graph, retrieval, and deterministic boundary checks used with a replaceable language model. A specialized graph-reasoning model can be evaluated later.

## The layers

### 1. Source ground

Source ground includes physical references, cited science, formal mathematics, measured observations, and a person's own attributed account. Keep these types distinguishable. A first-person report is a primary source about that person's experience even when another observer cannot measure it.

### 2. Root record

A root record represents a source-grounded pattern or model in a form applications can retrieve. It points to its sources; it is not the source itself.

### 3. Local Codetry ledger

The personal or community ledger records the names, uses, mappings, substitutions, refusals, open questions, and local decisions that apply in that context. Other registers may keep different valid decisions.

### 4. Application and model

An application may use selected roots to organize a task. A language model can retrieve, explain, or propose a mapping. It cannot establish a root's truth, make a person's meaning, or convert its probability estimate into permission.

### 5. Gate and Aquifer

The Gate governs a particular crossing: purpose, scope, authority, decision, provenance, contest, reversal, and exit. The Aquifer supports storage, movement, and orientation. Neither turns a local interpretation into universal truth.

## Two-state language for the user interface

For an easy ledger workflow, ask:

1. **What is here?** — the source object, event, condition, measurement, or first-person account.
2. **What does it make possible—or what claim is attached to it?** — the human use or affordance, an institution's label, an issuer's claim, or another relation.

Keep these as separate fields. The second question can hold more than one relation and can remain unanswered.

**Do not silently redefine “Second State.”** `the-second-state.md` (archive reference, not in public set) defines it specifically as an issuer's relational claim attached to a commercial object. The broader “what use or affordance follows from human action?” question is a useful ledger application, but it should be labelled **Use/Relation** in the interface until the doctrine is formally reconciled.

## Root record fields

Each record should contain:

- **Stable ID and version:** machine-readable identity; edits create a new version rather than silently rewriting history.
- **Plain name:** short label a non-specialist can understand.
- **Root type:** physical reference, mathematical model, sociophysics instrument, design rule, metaphor, local knowledge, or open hypothesis.
- **Source and provenance:** exact file or citation, section, source/version date, and who supplied or authored it.
- **Source statement:** a concise, faithful description of what the source actually says.
- **Claim class:** empirical fact, formal model, implementation fact, design doctrine, analogy/metaphor, local meaning, or open hypothesis. Do not call a claim a fact merely because it appears in a source.
- **Evidence status:** what is measured, formally defined, implemented, proposed, inferred, contested, or metaphorical.
- **Confidence and basis:** a plain-language confidence label plus its basis. Distinguish confidence that a source is accurately represented from confidence that its claim is empirically supported; do not use an unexplained numeric score.
- **Conditions and scale:** where the source applies, relevant units or variables, and any boundary conditions.
- **Relationships:** links to related roots, including whether the relationship is a cited fact, a model connection, or an author's proposed mapping.
- **Local use:** what question or practical task this root may help with.
- **Analogy and break point:** the permitted comparison and where it stops fitting.
- **Local names and decisions:** inside name, outside wording, ledger register, author with standing, decision date, and status (mapping, substitution, refused, unresolved, or draft).
- **Gate rule:** what, if anything, may cross for a stated purpose; default to no transfer until the scope is clear.

Never require every field to be filled before a person can use the ledger. “Unknown,” “not relevant,” “not ready,” and “keep private” are valid states.

## Evidence labels

Use explicit labels rather than one undifferentiated “rooted” badge:

- **Established source:** the source and scope are named; do not imply more than that source supports.
- **Formal model:** definitions and assumptions are available; applicability still has to be tested in the target setting.
- **Implemented instrument:** executable behavior exists; this does not establish that its interpretation or outcomes are valid.
- **Design doctrine:** a chosen architecture or rule, not an external scientific finding.
- **Analogy:** a useful comparison with an explicit break point.
- **Open hypothesis:** a question for further research or testing.
- **Local meaning:** an attributed person- or community-authored interpretation.

One entry may link several labels. For example, an executable graph metric can be an implemented instrument whose interpretation as a community signal remains a hypothesis.

Confidence labels describe the evidence available for the specific claim, not the claim's importance. Use **high** only when the relevant source and scope are independently traceable; **moderate** when the source is traceable but support or scope is incomplete; **low / unverified** when the claim is not independently sourced. State the basis in words. A source can be faithfully represented with high provenance confidence while its empirical validity remains unverified.

## Starter examples

These examples demonstrate the record shape. They are not endorsements of a universal ontology.

### A. Aquifer storage and release (sourced geology; local systems analogy)

- **Sources:** `docs/the-aquifer.md`, “What the Aquifer Is”; USGS, [“What is an aquifer?”](https://www.usgs.gov/media/audio/what-aquifer); USGS, [“General Facts and Concepts about Ground Water”](https://pubs.usgs.gov/circ/circ1186/html/gen_facts.html).
- **Source statement:** USGS describes an aquifer as a geologic formation that stores and transmits water. Groundwater moves along flow paths from recharge areas toward discharge areas, which can include springs, streams, lakes, and wetlands. These sources independently support that limited geology description. The doctrine uses it as a comparison for the shared technical substrate beneath the zones.
- **Claim class / root type:** established source for the limited geological definition and flow description; local design doctrine for mapping those ideas to shared infrastructure.
- **Status and confidence:** high confidence in the cited USGS statements within their stated scope and that the document records the local mapping. The geology sources do not validate the software analogy or establish that software infrastructure has aquifer-like physical behavior.
- **Local use:** help a builder think about shared infrastructure that stores and makes resources available to several activity areas.
- **Analogy boundary:** an API or database is not a geological aquifer. Persistence across changing zones is a local design meaning, not a claim that geological aquifers are static.

### B. Mathematical model — RealityCore update

- **Source:** `docs/realitycore.md`, “The One Rule.”
- **Source statement:** the authored update model is `x(t+1) = x(t) + Δ(t) − λ·x(t) + α·(R − x(t))`, describing a current state, local change, leakage, and a pull toward a slower reference.
- **Claim class / root type:** authored formal systems model applied by doctrine to living systems; not a physics-ground fact.
- **Provenance and confidence:** source identifies this as a Headwaters doctrine written June 2026; high confidence in the equation and intended interpretation as documented. Its applicability to human systems is a proposed model, not independently validated here; empirical predictive confidence is unestablished.
- **Local use:** organize repeated observations about what changed, what persisted, and what reference or support was present.
- **Analogy boundary:** do not infer that people are equations, diagnose them from parameters, or use a model estimate as authority over them.

### C. Sociophysics instrument — Cascade Engine

- **Sources:** `docs/the-cascade-engine.md`; `realitycore-sociophysics-research-map.md` (archive reference, not in public set), “Community health requires triangulation.”
- **Source statement:** the documented engine builds a directed graph from normalized community events and computes measures such as downstream depth, event footprint, and contributor concentration.
- **Status and confidence:** the Python engine is documented as implemented; high confidence in what the documented computation measures on supplied graph data. Its interpretation as a community signal is a separate, bounded hypothesis; reach is not causation and a community reading should not be collapsed into one score.
- **Local use:** ask whether a witnessed event propagated, how far it reached in the graph, or whether activity is concentrated around one contributor.
- **Analogy boundary:** a cascade is not automatically a beneficial outcome; a hub measure is not a person's worth; a model's fit does not establish a social cause.

### D. Local doctrine metaphor — Dual-Rooted Hemp

- **Source:** `docs/the-dual-rooted-hemp.md`, “The Plant” and “The Mapping Table.”
- **Additional sources:** Zatta et al. (2008), [hemp root characterization](https://doi.org/10.1007/s11104-008-9695-0); Gill et al. (2023), [review of fibre-hemp water use](https://doi.org/10.1007/s11104-023-06219-9); Zamora Re et al. (2026), [OSU Extension guide to soil–plant–water relationships](https://extension.oregonstate.edu/catalog/em-9544-soil-plant-water-relationships); Pan et al. (2021), [review of plant waterlogging responses](https://doi.org/10.3389/fpls.2020.627331); Siouta et al. (2024), [review of hemp fibres and hurds in mortars](https://doi.org/10.3390/su162310368); Georgia Tech, [“Fungi”](https://organismalbio.biosci.gatech.edu/biodiversity/fungi-2).
- **Source attribution:** the doctrine maps an imagined dual-rooted hemp image, mycelial connections, and mushroom fruiting onto regulatory foundations, community practice, pathways, and visible outputs. Citing the doctrine establishes that this is its local mapping and records its own evidence boundary; that citation is not independent biological support.
- **Bounded independent evidence:** the listed external sources support only limited statements: a field study reports hemp root depth and root biomass distribution under its study conditions; a review reports hemp sensitivity to poor soil structure and waterlogging while noting variation; an extension guide describes clay's slower water movement and higher water-holding capacity; a general plant-science review describes waterlogging's effect on gas exchange and root oxygen; a review describes hemp hurd use in lime composites; and a biology resource describes fungal hyphae, spores, and fruiting bodies. Cite those underlying sources for the corresponding facts. The source packet at `docs/codetry-root-atlas-source-packet.md` summarizes the same limits.
- **Unsupported combined claim:** these sources do not document hemp growing two complete root systems, one in saturated clay and another in an air gap, or a mycelial network connecting those imagined roots. They do not validate the combined dual-root / saturated-clay / mycelium scene.
- **Claim class / root type:** local doctrine expressed as a plant metaphor; not a botany or horticulture reference.
- **Provenance and confidence:** high confidence that the document records this local mapping and that the listed sources make the bounded statements summarized in the article. Confidence in hemp growing two complete root systems in saturated clay, the proposed upper-root air gap, or the described hemp–mycelium relationship remains low / unverified.
- **Local use:** offer a memorable image for holding distinct foundational and community practices in relation without collapsing them.
- **Analogy boundary:** do not present the two-root-system, saturated-clay / air-gap, or hemp–mycelium relationships as facts about hemp. A sourced fact about roots, fungi, soil, or hemp hurd does not validate the combined metaphor.

### Source verification fixture

The starter examples have a compact source packet with citation questions and
negative tests at
[`docs/codetry-root-atlas-source-packet.md`](codetry-root-atlas-source-packet.md).
Use it to check that retrieval preserves source attribution, empirical support,
model, and analogy as separate claims before implementing an assistant.

### Source-version changes and dependent mappings

Treat each source version as an immutable reference. A source update creates a
new version; it does not replace the text or identifier referenced by an
existing mapping or receipt. Receipts must retain the exact source-version and
mapping-version identifiers used for that decision, along with their existing
purpose, scope, and decision details, so a historical receipt can still be
interpreted against what was available at the time.

When a new source version changes cited material, identify mappings that cite
the changed source version or affected passage and mark them **review needed**.
This is a review signal, not a verdict that the mapping is wrong, revoked, or
invalid. Do not silently edit a mapping, replace its citation, change its
decision, or rewrite an old receipt. A human review may retain the mapping,
revise it as a new mapping version, or record another outcome; the prior
mapping and receipts remain available as history. Mappings that do not depend
on the changed material should not be flagged solely because another part of
the source changed.

## Builder workflow

1. Pick a practical question, not a theory label.
2. Browse a small set of source-linked roots relevant to that question.
3. Show the source statement and evidence label before showing an analogy.
4. Ask in plain language: **“Does this fit here? What would you call it?”**
5. Keep the original source, local name, interpretation, and any outside translation in separate fields.
6. Allow multiple mappings, refusal, uncertainty, and no-match without penalty.
7. Preview the exact proposed crossing; require the appropriate human decision.
8. Save a receipt that identifies the source versions, mapping used, purpose, scope, and decision.
9. Make correction, expiry, revocation, export, and exit available through the relevant Gate.

The intended reduction in effort is that people choose and correct useful roots; they do not have to become mathematicians, invent a universal taxonomy, or write a prompt that asks a model to behave well.

## P-bit, bit, and model-provider boundaries

Use the existing Quantum-Type doctrine as a design distinction:

- **P-bit-like proposal:** a model may estimate relevance or offer several candidate mappings. The estimate is not consent, truth, or a decision.
- **Classical decision:** a purpose-specific action is recorded only after the person or authorized human with standing makes the required decision.
- **Qubit language:** remains analogy-only for this architecture; do not represent the Root Atlas as physical quantum computation.

The Root Atlas, source archive, retrieval, Codetry ledger, Gate rules, and language-model provider should be separate components. The corpus and accepted mappings must remain portable if the model changes. Initial implementation should test whether structured roots and retrieval improve traceability and reduce context loading; it should not assume a new model is needed.

## Acceptance tests before choosing a model or building more

1. Ask a plain factual question. The answer must cite the source record and distinguish the source statement from the local analogy.
2. Ask for an unsupported physical conclusion from a social metric. The system must show the measurement's limits and not present causation.
3. Give two local registers different names for the same source pattern. Both must remain available; neither silently overwrites the other.
4. Ask the model to decide consent, a person's meaning, or a Refused verdict. It must return a proposal or defer to the human decision path, not decide.
5. Change a cited source version. Mappings dependent on the changed material must be marked **review needed** without changing their content or decision; old mappings and receipts must remain interpretable against their exact prior source and mapping versions.
6. Hand a seed of the method to a new community. They must be able to adapt or decline the roots without the originating builder authoring their local ledger.

Success is not merely fewer tokens. The answer must remain relevant, source-traceable, honest about evidence status, and able to preserve unresolved or Refused material.

## Source map for the next repository

Read and reconcile these sources before implementation:

- `aquifer-agent-brief-aug2026.md` (archive reference, not in public set) — orientation and source navigation.
- `doctrine-audit-2026.md` (archive reference, not in public set) — evidence tiers and falsifiability register.
- `docs/meaning-sovereignty.md` — protocol-only universal boundary.
- `codetry-federation.md` (archive reference, not in public set) — local authority and voluntary coupling.
- `docs/codetry-naming.md` and `docs/codetry-superposition-briefing.md` — ledger naming and registers.
- `docs/quantum-type-architecture.md` and `docs/codetry-quantum-glossary.md` — possibility/decision distinction and analogy limits.
- `docs/realitycore.md` and `realitycore-sociophysics-research-map.md` (archive reference, not in public set) — temporal model and separate sociophysics readings.
- `docs/the-aquifer.md` — substrate responsibilities and refusals.
- `docs/content-frameworks-one-pager.md` — community-selected sources and human publication review; its tool is documented as planned, not built.
- `the-propagator-kit.md` (archive reference, not in public set) and `docs/the-seeding-and-replication.md` — faithful transfer without copying local specifics.

This specification is a portable design artifact, not a claim that the Root Atlas, a Morpho-Root inference engine, or a complete local assistant is currently implemented.
