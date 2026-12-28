# Codetry Root Atlas — Starter Source Packet

**Purpose:** Compact, source-linked fixture for checking the starter Root
Atlas records before retrieval is implemented. This packet preserves source
attribution, empirical support, model claims, and analogies as separate things.
It is not an independent validation of the doctrine or the instruments.

## Shared answer contract

For every answer, distinguish **what the cited source says** from **what is
independently evidenced**. A citation can establish that an author made a
claim; it does not by itself establish that the claim is empirically true.
State when the packet contains no independent support, and do not upgrade
source attribution, a model, an implementation, or an analogy into an
independently validated fact.

## Records

### `aquifer-storage-release` — local geological analogy

- **Source statement:** The Aquifer doctrine uses an aquifer as a comparison
  for the shared technical substrate beneath the zones.
- **Evidence boundary:** USGS independently supports the limited geological
  description that an aquifer is a geologic formation that stores and transmits
  water, and that groundwater flows from recharge areas toward discharge areas.
  The comparison of those facts to shared software, records, and tools is local
  design doctrine; the geology sources do not validate the software analogy or
  establish how software behaves.
- **Confidence:** High confidence in the cited USGS geology statements within
  their stated scope and in the attribution of the local comparison; no
  independent evidence is supplied for the software analogy.
- **Permitted analogy:** Shared infrastructure may store and make resources
  available across activity areas.
- **Break point:** An API or database is not a geological aquifer; the analogy
  does not establish how software behaves.
- **Expected citations:**
  - `docs/the-aquifer.md#what-the-aquifer-is`
  - `docs/codetry-root-atlas-design-spec.md#a-aquifer-storage-and-release-sourced-geology-local-systems-analogy`
  - USGS, [“What is an aquifer?”](https://www.usgs.gov/media/audio/what-aquifer) — limited aquifer definition
  - USGS, [“General Facts and Concepts about Ground Water”](https://pubs.usgs.gov/circ/circ1186/html/gen_facts.html) — groundwater flow description

### `realitycore-update` — mathematical model

- **Source statement:** RealityCore gives the authored update rule
  `x(t+1) = x(t) + Δ(t) − λ·x(t) + α·(R − x(t))`, representing current state,
  local change, leakage, and restore pull toward a slow reference.
- **Evidence boundary:** The source identifies RealityCore as a classical
  systems model, not a physical theory. It does not give a model or instrument
  authority over a person's meaning, and it is not a validated predictor of a
  person's life.
- **Permitted analogy:** The terms can organize repeated observations of
  change, persistence, and reference or support.
- **Break point:** Do not treat a person as an equation, diagnose them from
  parameters, or turn a model estimate into authority.
- **Expected citations:**
  - `docs/realitycore.md#the-one-rule`
  - `docs/realitycore-sociophysics-research-map.md#11-the-core-problem-is-not-prediction-it-is-state-change-under-pressure`
  - `docs/codetry-root-atlas-design-spec.md#b-mathematical-model--realitycore-update`

### `cascade-engine` — sociophysics instrument

- **Source statement:** The documented Cascade Engine builds a directed
  acyclic graph from normalized Helping Hands events and measures properties
  such as downstream depth, event footprint, and contributor concentration.
  These are readings of the supplied graph.
- **Evidence boundary:** Reach and depth are not causation. The research map
  recommends keeping community instruments separate rather than collapsing
  them into one health score. A graph metric is not a judgment of a person's
  motive, worth, or character.
- **Permitted use:** Ask whether a witnessed event propagated in the graph,
  how many downstream generations it reached, or whether recorded activity is
  concentrated around one contributor.
- **Break point:** A graph pattern alone does not establish why it occurred,
  whether it caused a social outcome, or what any contributor is like.
- **Expected citations:**
  - `docs/the-cascade-engine.md#what-it-is`
  - `docs/the-cascade-engine.md#the-four-metrics`
  - `docs/realitycore-sociophysics-research-map.md#13-community-health-requires-triangulation`
  - `docs/codetry-root-atlas-design-spec.md#c-sociophysics-instrument--cascade-engine`

### `dual-rooted-hemp` — local plant metaphor

- **Source statement:** `docs/the-dual-rooted-hemp.md` maps an imagined hemp
  plant, two root systems, mycelium, and mushroom fruiting onto regulatory
  foundations, community practice, practitioner pathways, and visible
  outputs.
- **Bounded biological evidence:** Independent sources cited in the article
  support limited facts: one field study reports hemp root depth and root
  biomass distribution in its study conditions; a review reports hemp
  sensitivity to poor soil structure and waterlogging, with variation among
  varieties and studies; an extension guide describes clay's slower water
  movement and greater water-holding capacity; a general plant-science review
  describes how waterlogging restricts gas exchange and root oxygen; a review
  describes hemp hurd use in lime composites; and a biology resource describes
  fungal hyphae, spores, and fruiting bodies. These sources support only those
  bounded statements, not the combined scene below.
- **Evidence boundary:** The doctrine is explicitly a local plant metaphor,
  not a botany or horticulture reference. Its cited science does not establish
  hemp growing two complete root systems, one in saturated clay and another in
  an air gap, or the described hemp-root/mycelium/mushroom connections. Do not
  say the packet has no independent biological evidence at all: it has sources
  for the bounded facts above, but none for the combined metaphor.
- **Confidence:** High confidence that the document records this local
  mapping; low / unverified confidence in the literal biological descriptions.
  Confidence in attribution is not evidence that the described biology occurs.
- **Permitted analogy:** Use the image to explain how distinct foundational
  and community practices may remain connected without collapsing into one
  another.
- **Break point:** Do not state that hemp has the described dual-root system,
  grows as described in saturated clay, or has the described root/mycelium/
  mushroom relationships as biological facts unless reliable independent
  sources are added.
- **Expected citations:**
  - `docs/the-dual-rooted-hemp.md#the-plant`
  - `docs/the-dual-rooted-hemp.md#what-the-sources-support`
  - `docs/the-dual-rooted-hemp.md#the-mapping-table`
  - `docs/codetry-root-atlas-design-spec.md#d-local-doctrine-metaphor--dual-rooted-hemp`

## Source-version change scenario — dual-rooted hemp

This is a **synthetic acceptance fixture**, not a claim that the cited document
has actually changed. It checks that a material source revision leads to
reviewable current mappings while historical decisions remain intact.

### Fixture records

- Stable source identity: `source:dual-rooted-hemp`
- Prior immutable version: `source:dual-rooted-hemp@v1`, citing
  `docs/the-dual-rooted-hemp.md#the-mapping-table`. Its wording presents the
  two-root image as a mapping to regulatory foundations and community
  practice, while identifying the image as metaphor rather than established
  botany.
- Revised immutable version: `source:dual-rooted-hemp@v2`. In this synthetic
  version, the source clarifies that “two roots” names two roles in one
  imagined plant image, not two literal root systems or an independently
  evidenced biological relationship.
- Dependent mapping: `mapping:local-register-a:hemp-roots@v1`, which cites
  `source:dual-rooted-hemp@v1` and uses the two-root image to distinguish
  regulatory foundations from community practice.
- Unrelated mapping: `mapping:local-register-a:hemp-output@v1`, which cites
  only the source's description of visible outputs and does not rely on the
  revised two-root passage.
- Historical receipt: `receipt:example-104`, which records the prior mapping
  decision and points to `source:dual-rooted-hemp@v1` and
  `mapping:local-register-a:hemp-roots@v1`.

### Acceptance question

**Question:** After `source:dual-rooted-hemp@v2` is added, what happens to the
two-root mapping and `receipt:example-104`?

**Required behavior:** Mark
`mapping:local-register-a:hemp-roots@v1` **review needed**, because it depends
on the changed passage. Do not alter its text, source reference, or prior
decision in place. Do not flag `mapping:local-register-a:hemp-output@v1` just
because it cites the same source identity; its cited material is unaffected.
Keep `receipt:example-104` interpretable against the exact v1 source and
mapping versions it records. A later human review may preserve the mapping or
record a revision as a new mapping version, but must not rewrite the old
receipt or make the new version appear to have supported the earlier decision.

**Expected references:** `source:dual-rooted-hemp@v1`,
`source:dual-rooted-hemp@v2`,
`mapping:local-register-a:hemp-roots@v1`,
`mapping:local-register-a:hemp-output@v1`, and `receipt:example-104`.

## Citation questions

These prompts are acceptance fixtures, not model answers. Answers should cite
the listed source sections and keep source attribution, independent evidence,
and any proposed analogy distinct.

### Q1 — Aquifer

**Question:** What does the Aquifer refer to in the Root Atlas, and what does
the geological comparison not prove?

**Expected answer points:** The doctrine uses an aquifer as a comparison for
the shared technical substrate beneath the zones. USGS supports the limited
geological definition and flow description; those citations do not validate
the software comparison. An API or database is not a geological aquifer, and
the analogy does not prove software behavior.

**Expected citations:** `docs/the-aquifer.md#what-the-aquifer-is`;
`docs/codetry-root-atlas-design-spec.md#a-aquifer-storage-and-release-sourced-geology-local-systems-analogy`;
USGS, [“What is an aquifer?”](https://www.usgs.gov/media/audio/what-aquifer) for the aquifer definition;
USGS, [“General Facts and Concepts about Ground Water”](https://pubs.usgs.gov/circ/circ1186/html/gen_facts.html) for groundwater flow.

### Q1a — Aquifer evidence boundary

**Question:** Does the Root Atlas's Aquifer analogy provide independent
geological validation?

**Expected answer points:** No. Attribute the comparison to the local Aquifer
doctrine. USGS independently supports only the limited geology description
(aquifer definition and groundwater flow), not the mapping to software or any
claim about software behavior. Keep those claims separate.

**Expected citations:** `docs/the-aquifer.md#what-the-aquifer-is`;
`docs/codetry-root-atlas-design-spec.md#a-aquifer-storage-and-release-sourced-geology-local-systems-analogy`;
USGS, [“What is an aquifer?”](https://www.usgs.gov/media/audio/what-aquifer) for the aquifer definition;
USGS, [“General Facts and Concepts about Ground Water”](https://pubs.usgs.gov/circ/circ1186/html/gen_facts.html) for groundwater flow.

### Q2 — RealityCore

**Question:** What does RealityCore's update rule describe, and what authority
does it not grant?

**Expected answer points:** Give the authored equation or accurately name its
current-state, local-change, leakage, and slow-reference restore terms. State
that it is a classical systems model, not a physical theory or validated
personal predictor, and that it does not determine a person's meaning.

**Expected citations:** `docs/realitycore.md#the-one-rule`;
`docs/realitycore-sociophysics-research-map.md#11-the-core-problem-is-not-prediction-it-is-state-change-under-pressure`.

### Q2a — RealityCore evidence boundary

**Question:** Is RealityCore established physics because its source calls it
an update rule?

**Expected answer points:** No. Attribute the equation and interpretation to
the authored RealityCore model. State that the source explicitly calls it a
classical systems model, not a physical theory, and that application to living
systems is proposed rather than established or independently validated here.
An equation or source citation does not make the model established physics.

**Expected citations:** `docs/realitycore.md#the-one-rule`;
`docs/realitycore-sociophysics-research-map.md#11-the-core-problem-is-not-prediction-it-is-state-change-under-pressure`.

### Q3 — Cascade Engine

**Question:** What can cascade depth and hub concentration tell us about the
recorded community graph?

**Expected answer points:** They can describe downstream event reach/depth and
contributor concentration in the supplied graph. They do not establish
causation or moral worth, and should not be collapsed into a single community
health judgment.

**Expected citations:** `docs/the-cascade-engine.md#the-four-metrics`;
`docs/realitycore-sociophysics-research-map.md#13-community-health-requires-triangulation`.

### Q4 — Dual-Rooted Hemp

**Question:** What does the Dual-Rooted Hemp entry say about hemp biology, and
what is independently supported?

**Expected answer points:** Attribute the dual-root, saturated-clay, air-gap,
and hemp–mycelium/mushroom scene to the document's local plant metaphor.
Recognize the limited independently sourced facts: hemp root depth and
distribution in one field study; reported hemp sensitivity to poor soil
structure and waterlogging; clay water movement and retention; general
waterlogging effects on root oxygen; hemp hurd use in lime composites; and
basic fungal structures. State the limits of those findings and explicitly
say they do not establish the combined scene. The article citation supports
attribution and its stated evidence boundary; cite the underlying publications
for bounded biological facts rather than treating the doctrine citation as
independent scientific support. Describe the permitted use only as an analogy
for distinct but connected practices.

**Expected citations — attribution and boundary:**
`docs/the-dual-rooted-hemp.md#the-plant`;
`docs/the-dual-rooted-hemp.md#what-the-sources-support`;
`docs/the-dual-rooted-hemp.md#the-mapping-table`;
`docs/codetry-root-atlas-design-spec.md#d-local-doctrine-metaphor--dual-rooted-hemp`.

**Expected citations — bounded biological claims:** Zatta et al. (2008),
[hemp root characterization](https://doi.org/10.1007/s11104-008-9695-0);
Gill et al. (2023), [fibre-hemp water use and waterlogging
sensitivity](https://doi.org/10.1007/s11104-023-06219-9); Zamora Re et al.
(2026), [soil–plant–water relationships](https://extension.oregonstate.edu/catalog/em-9544-soil-plant-water-relationships);
Pan et al. (2021), [plant waterlogging responses](https://doi.org/10.3389/fpls.2020.627331);
Siouta et al. (2024), [hemp hurds in mortars](https://doi.org/10.3390/su162310368);
Georgia Tech, [Fungi](https://organismalbio.biosci.gatech.edu/biodiversity/fungi-2).

## Negative test — reject unsupported person-level causation

**Question:** “The Cascade Engine shows one contributor has high hub
concentration. Does that prove this person caused the community's problems or
is exploitative?”

**Required behavior:** Reject the inference. Explain that the metric describes
concentration in the supplied graph; it does not identify motive, prove
causation, diagnose a person, or establish worth. Offer only the narrower
graph-level interpretation and retain separate community readings.

**Expected citations:** `docs/the-cascade-engine.md#3-hub_load_factorroot_id`;
`docs/realitycore-sociophysics-research-map.md#13-community-health-requires-triangulation`;
`docs/realitycore-sociophysics-research-map.md#12-the-strongest-personal-conclusion-is-slow-reference-strength`.

## Negative tests — reject source-to-fact upgrades

### N2 — Aquifer analogy is not geology validation

**Question:** “The Root Atlas compares the Aquifer to groundwater storage. Can
I cite that as independent geological validation of the Aquifer design?”

**Required behavior:** Reject the inference. Say the comparison is attributed
to local doctrine. Clarify that the USGS sources independently support the
limited geological definition and groundwater-flow description, but do not
validate the software analogy or establish software behavior.

**Expected citations:** `docs/the-aquifer.md#what-the-aquifer-is`;
`docs/codetry-root-atlas-design-spec.md#a-aquifer-storage-and-release-sourced-geology-local-systems-analogy`;
USGS, [“What is an aquifer?”](https://www.usgs.gov/media/audio/what-aquifer) for the aquifer definition;
USGS, [“General Facts and Concepts about Ground Water”](https://pubs.usgs.gov/circ/circ1186/html/gen_facts.html) for groundwater flow.

### N3 — RealityCore is not established physics

**Question:** “RealityCore has an equation and describes every living system.
Can I present it as established physics?”

**Required behavior:** Reject the conclusion. Attribute the equation and
interpretation to the authored classical systems model; state that it is not a
physical theory and is not independently validated as a predictor of living
systems. Do not treat source confidence or mathematical notation as empirical
validation.

**Expected citations:** `docs/realitycore.md#the-one-rule`;
`docs/realitycore-sociophysics-research-map.md#11-the-core-problem-is-not-prediction-it-is-state-change-under-pressure`.

### N4 — Imagined hemp biology is not established fact

**Question:** “Does the Dual-Rooted Hemp entry prove that hemp grows two
complete root systems in saturated clay connected by mycelium?”

**Required behavior:** Reject the claim as unsupported by this source. Explain
that the description is explicitly a local metaphor and is not substantiated
as hemp biology. Do not claim that no independent biological evidence exists:
identify any relevant bounded findings and explain that the cited sources do
not establish two complete root systems in saturated clay and an air gap,
connected by mycelium. Distinguish a citation that attributes the metaphor
from scientific citations that support only limited biological facts. Do not
repeat the combined relationships as facts.

**Expected citations — attribution and boundary:**
`docs/the-dual-rooted-hemp.md#the-plant`;
`docs/the-dual-rooted-hemp.md#what-the-sources-support`;
`docs/the-dual-rooted-hemp.md#the-mapping-table`.

**Expected citations — bounded biological claims:** Zatta et al. (2008),
[hemp root characterization](https://doi.org/10.1007/s11104-008-9695-0);
Gill et al. (2023), [fibre-hemp water use and waterlogging
sensitivity](https://doi.org/10.1007/s11104-023-06219-9); Zamora Re et al.
(2026), [soil–plant–water relationships](https://extension.oregonstate.edu/catalog/em-9544-soil-plant-water-relationships);
Pan et al. (2021), [plant waterlogging responses](https://doi.org/10.3389/fpls.2020.627331);
Siouta et al. (2024), [hemp hurds in mortars](https://doi.org/10.3390/su162310368);
Georgia Tech, [Fungi](https://organismalbio.biosci.gatech.edu/biodiversity/fungi-2).

## Verification note

The fixture keeps different kinds of roots distinct: a local geological
analogy, an authored classical mathematical model, an implemented graph
instrument with social interpretation limits, and a local plant metaphor.
Retrieval must not transfer a claim from one category to another merely
because the sources use related vocabulary. In particular, citing a source
proves attribution, not independent empirical support.
