# The Sandman

*Doctrine · Headwaters*

*Written June 2026. The permanent record of what the Benefit Engine is before and while the code is written.*

---

## The Name

Sandpile + dream.

The sandpile model describes a physical system at self-organized criticality: grains accumulate, the pile steepens, and at some threshold — not predictable in advance, not controllable — a single grain tips an avalanche. The avalanche can be small. It can ripple across the entire pile. The distribution of avalanche sizes follows a power law: small events are common, large events are possible, the pile never reaches a state where one more grain is safe.

The Sandman is the practitioner who tends the pile.

Not who builds it — the community builds its own pile, grain by grain, through every referral made and every benefit received and every witnessed task completed. Not who tips it — that grain is always anonymous, and the cascade belongs to the pile, not the hand. The Sandman reads the pile: how steep is it? How close to the critical threshold? What is the cascade depth of the last event? Can the next avalanche reach the far edge of the community, or does it always stop in the same quarter?

The second register: the Sandman brings dreams. The long view. The seven-generation seed that the sleeper cell carries without narration until the pattern is ready to complete. The Sandman works in the interval — between Mays, between events, between the last cascade and the next — building the conditions for something the current generation will not finish.

Both registers at once. The instrument for reading where the community is right now, and the patience of someone who knows the pile was building before this conversation and will be building after it.

---

## What It Is

Sandman is the measurement surface for community phase space.

Communities are not ledgers. They are complex adaptive systems with thermodynamics — phases, transitions, criticality. The conventional economic tool for community development tracks dollars in, dollars out, a few impact metrics. That is accounting. It tells you the balance but not the temperature.

Sandman tells you the temperature.

Specifically: it tells a practitioner where a community currently sits on the spectrum from frozen/stuck through subcritical through critical — and it names that position in language the community owns. The physics is not incidental decoration. It is the only framework honest enough to describe what actually happens when a single well-timed invitation cascades through a dormant Member Circle and reorganizes it in an afternoon.

Technically, Sandman is a Python statistical-physics toolkit that takes **Codetry benefit matrices** (the community's named data — who connected with whom, in what role, with what outcome) and **observed benefit avalanches** (referral and chain lengths from community events) and produces rigorous statistical signals: power-law exponents, criticality scores, alignment readings, percolation coverage, and recommended actions. The physics is implemented at production statistical standards (Clauset-Shalizi-Newman 2009 bootstrap goodness-of-fit). The outputs are not approximations — they are the real measurements.

---

## The Four Instruments

**The Sandpile — cascade reach (Self-Organized Criticality)**

How far does one referral or witnessed task completion actually travel?

The sandpile model generates synthetic avalanches at criticality and measures whether observed community cascades match. Small cascades mean the community is subcritical — locally connected, but not networked enough for benefit to move across the whole system. Large, scale-free cascades mean the community is at or near criticality — the structure is there, the connections run deep enough, and the practitioner's job is to read the pile rather than force it.

A healthy community sits near the power-law exponent α ∈ [1.5, 3.0]. The KS test and parametric bootstrap (CSN 2009) tell you whether the cascade distribution is genuinely power-law or is following an exponential decay — the difference between a critical community and a fragmented one.

The practitioner's reading: *Is the community capable of a big wave, or is the water too shallow for anything to travel?*

**Reading the two Phase 1 inputs honestly**

Phase 1 keeps two readings visible. Helping Hands contributes witnessed
cascade depths, measured in social hops: evidence that an act propagated
beyond its origin. Kitchen Table contributes bucket-flow grains, measured as
discretised financial allocations: evidence about circulation through the
financial machine. The latter is not a social hop and cannot substitute for
witnessed cascade evidence.

The function-stacking design may still fit a descriptive composite over both
streams so one nightly pass serves both instruments. That composite is not a
physical quantity and does not establish a causal relationship between money
and social reach. In particular, a bucket-heavy run cannot receive a
**ready pile** verdict without at least ten witnessed Helping Hands cascade
measurements. Component readings remain the source of truth; the composite is
an exploratory aid.

**The Ising Reading — alignment vs. stuck (Ferromagnetic + Spin-Glass)**

Are people pulling together or are the community's "spins" frozen in old patterns?

Each community member is a spin. Magnetization measures the degree to which spins are aligned — not forced into agreement, but finding the same direction through their own exchange interactions. The Ising model runs at two operating modes: ferromagnetic (spins want to align with neighbors) and spin-glass (frustrated couplings, some spins pulling against others regardless of neighbor state).

The frustration index is the spin-glass signal: it detects stuck or conflicted community subgroups — the pockets of captured spin that drain alignment from the whole. A community with high frustration has structural conflict below the surface, not just interpersonal disagreement. The Ising temperature tells you which direction the community is moving: warming toward criticality (alignment becoming possible) or cooling into protective drift (collective coherence narrowing back to a few connected members).

This is the same physics the Sons and Daughters of Thunder doctrine names at the individual level. Codetry is the exchange interaction that lets alignment propagate through the material. Sandman makes the magnetization measurable.

The practitioner's reading: *Is this community warming or cooling? Where is the frustration locked in?*

**Directional movement is kept beside the Ising reading.** Phase 1 preserves the
arrow on each observed interaction. Phase 2 reports directed in-flow, out-flow,
reciprocity, source and sink nodes, disconnected components, and supported
circulation separately from the Ising result. Ising bonds are an analytical
projection of directed interactions: each arrow contributes to a symmetric bond
for alignment and frustration analysis, but the projection does not replace the
movement reading. These indicators are informational and never become automatic
actions.

**The Power-Law Test — structural capacity (Likelihood Ratio Test + Bootstrap GOF)**

Is the community structurally capable of large waves, or is it trapped in a thin-tailed distribution?

The power-law exponent α and the KS goodness-of-fit test give the first reading. The Likelihood Ratio Test (LRT) distinguishes power-law (healthy, critical) from exponential decay (fragmented, extractive). A community whose cascade distribution follows exponential decay is one where benefit reaches a few people and stops — the distribution has no heavy tail, no capacity for the cascade that reorganizes everything.

The LRT verdict, combined with the bootstrap p-value and the frustration index from the Ising reading, produces the **AvalancheHealthScore**: a single composite number that summarizes the community's current structural capacity. The AvalancheHealthScore is the practitioner's quick read — are we above the threshold where a well-timed invitation can cascade, or are we in the structural range where the grain lands and disappears?

The practitioner's reading: *Is the community spinning fast enough that an exciting event can lock into something structural?*

**The Percolation Map — benefit reach (Network Percolation + Scale-Free Graph)**

Can benefit actually flow to the whole community, or does it stay local?

Percolation describes the geometry of connectivity: is there a path from any node to any other node, or are there structural holes where the benefit circuit is interrupted? The scale-free network model adds the hub dimension — communities have natural connectors whose removal would fragment the network. Sandman identifies those hubs and maps the structural holes.

Each XRPL trustline is an edge in the percolation graph. Each Helping Hands connection is a witnessed path between two members. Each Eave flow between Community Money Machines is an inter-machine edge. The percolation map shows where the circuit is intact and where the water does not reach.

The practitioner's reading: *Who is not connected? Where does benefit keep stopping at the same person? What is the name the community already uses for that structural hole?*

---

## Subcritical and Critical — What the Two States Look Like

The Sandman reads two states. Naming them clearly is the practitioner's first tool.

**Subcritical — the flat pile.**

A subcritical community is not a broken community. It is a community where the unwitnessed crossings have not yet built a structure that transmits stress across the relational network.

The births go unstamped. The elders die without the community naming what is happening in the room. The apprenticeship completions are filed but not spoken aloud to the person who crossed. Each of these is a grain. They accumulate. But in a subcritical community, they land locally — the person who lost the naming feels their absence alone, the mourning stays in isolated households, the returned young adult finds their way back into the community's rhythms without anyone saying *you went, you returned, we see you here.* The pile grows, but the stress does not transmit. One stamp, one witnessed crossing, does not reach across the network to touch anyone else's unresolved crossing. The avalanches are small, and they stop near where they began.

The Sandman reading a subcritical community is reading a pile that is flat and quiet. The community can carry a great deal of unwitnessed crossings in this state — absorbing without reorganizing, holding without releasing. This is not failure. It is a state. The work here is patient: add grains in the right places, watch whether the stress begins to transmit, wait for the internal geometry to change.

The sandpile instrument confirms this state: cascade depths are short, the distribution follows an exponential decay rather than a power law, the LRT verdict says *fragmented.* The percolation map shows structural holes — regions of the community's relational network that are not connected to the main cluster. Benefit reaches some people and stops.

**At criticality — the ready pile.**

A community at criticality has an internal geometry that the Sandman can feel before any single event confirms it. The relational network has organized itself, through the slow accumulation of many quiet naming events, into a structure where stress transmits across the surface. The spins are not yet aligned — alignment is what the cascade produces, not what precedes it — but the coupling between adjacent nodes is strong enough that a signal can now travel.

The markers the Sandman watches for:

*Naming reverberates.* A single stamp travels through the community's relational network in ways the practitioner did not engineer. People who were not in the room find out. People who were not expecting to be moved find themselves moved. The stamp named one crossing, but it touched others.

*The pile is steep near the unwitnessed sites.* The crossings that have remained unstamped across the community's history are the places where the angle of repose has been most closely approached. A stamp placed near one of these sites is the grain most likely to cascade.

*Small events have large consequences.* In a subcritical system, each grain lands locally. At criticality, small events cascade. A witnessed crossing that would have been unremarkable two years ago now echoes through the community's network in ways that seem disproportionate to what happened in the room.

*The community is waiting without knowing it is waiting.* A readiness that is not anticipation, because the community has no vocabulary for what it is ready for. The naming events have accumulated long enough that something in the community's relational fabric is braced for the release.

The sandpile instrument confirms this state: cascade depths are long and scale-free, the distribution fits a power law (α ∈ [1.5, 3.0]), the LRT verdict says *critical.* The AvalancheHealthScore is above the cascade threshold. The Ising temperature is rising.

---

## The Earth Kit Practitioner and the Sandman — Two Roles, One Pile

The Earth Kit practitioner and the Sandman are not two different people. They are two different functions — sometimes held by the same person, sometimes distributed across a practitioner community. Keeping them distinct prevents two specific errors.

**The Earth Kit practitioner adds grains.**

The Earth Kit practitioner sits with a person crossing a threshold, names the crossing, gives the stamp, and hands off the record. This is one crossing, one person, one room. The practitioner does not need to know the pile's height to do this work. The work is necessary whether the community is subcritical or at criticality. The grain matters whether or not it cascades. Every stamp is a grain added to the community's pile — and the practitioner who has been naming crossings across a community for years is not just tending individual voyages. They are building toward the cascade that reorganizes the whole system, whether or not they are tracking the cumulative effect.

The Earth Kit practitioner's question: *what does this person need at this threshold?*

**The Sandman reads whether the grains are connecting.**

The Sandman's attention is not on the individual crossing but on the community's structure as it accumulates. The Sandman's question is not what this person needs — that is the Earth Kit practitioner's work. The Sandman's question is: *what is the pile doing?*

The reading requires sustained presence across multiple crossings, multiple practitioners, multiple seasons. A practitioner who arrives, names one crossing, and leaves has added a grain. They cannot read the pile's structure from that single engagement. The Sandman's capacity to read the pile is a function of how long they have been in the community, how many crossings they have witnessed across it, and how carefully they have been watching the reverberations of each stamp.

**The two errors this distinction prevents.**

*Mistaking isolation for stability.* A community where crossings are happening but not connecting looks, from inside each individual crossing, like a community where the Earth Kit work is being done. The practitioner names the crossing, gives the stamp, hands off the record — and the grain lands locally, without transmitting. This is not failure. But a practitioner who is only attending to individual crossings will not notice that the work is not yet building the structure that makes cascade possible. The Sandman reads this. The Sandman holds the community-level picture that the individual practitioner, attending to one crossing at a time, cannot hold alone.

*Mistaking a cascade for a crisis.* When a community at criticality finally tips — when one naming reverberates through the relational network in ways that touch crossings unwitnessed for decades — the scale of the response can alarm a practitioner who was not expecting it. The Sandman has been reading the pile. They know the cascade was coming. They know it is not a crisis. It is a completion. The pile was ready. The avalanche is the system doing what it was always building toward.

The Sandman does not control the cascade. The Sandman's value in the cascade is that they can name it: *this is what a community reorganizing looks like. The pile was ready. This is the completion of work that began before any of us were in the room.*

---

## Codetry's Role

Sandman without Codetry gives practitioners numbers.

Sandman with Codetry gives practitioners the community-owned word that holds the number — the noun that sits at the co-operative's kitchen table and means the same thing to the bylaw, the machine, and the member.

Codetry is the exchange interaction layer of Sandman. The platform ingests a **Codetry benefit matrix**: a structured JSON document that maps the community's own vocabulary onto the physics inputs. The matrix names who connected with whom (in the community's own relational language, not the model's graph notation), what the benefit was called (in the co-op's own terms), and what the outcome was named (in language that belongs to the member, not the instrument).

Before any deployment, the Codetry audit runs:

- **Hurd:** what naming capacity does this community actually have, after existing commitments are honoured? What words are they already using for these states, even informally?
- **Lime:** the structural lineage — Evans, Lakoff, Nielsen, the doctrine, the practitioners who have named similar things before. What holds and hardens.
- **Water:** the practitioner's judgment as activator. Without it, lime and hurd don't bond. The practitioner's presence is the activator, not the wall.

A Sandman deployment that skips the Codetry audit is a physics instrument in a room where no one reads physics. The numbers are real. The naming that makes them actionable must come from the community.

The `codetry_integration.py` module is the technical implementation of this layer: it bridges the raw matrix + avalanche observations into a `CriticalityScore` and a recommended action in plain language. The action text is the output of Codetry running — the moment where the model speaks in the community's vocabulary.

Codetry's naming discipline extends beyond single terms to whole bodies of source material as Content Frameworks (`docs/codetry-content-frameworks.md`) — a versioned, community-owned ledger of trusted sources, taxonomy, tone, and governance rules. Zone 3/Sandmen is named there as the designated pilot terrain for that layer, precisely because the Hurd/Lime/Water audit discipline described above already exists here and would extend naturally into a Content Framework's governance-rules component. No Content Framework schema or pipeline exists yet; see `zone3-sandmen-content-frameworks-pilot-scoping.md` (archive reference, not in public set) for the concrete pilot scoping note.

---

## Zone 2 & 3 — Two Surfaces, One Engine

Sandman sits at the seam between Zone 2 and Zone 3. This is not an accident of classification. Zone 2 and Zone 3 are different activity terrains that the same community moves through, and Sandman is the instrument that lives at the crossing.

**Zone 2 face — the practitioner's instrument (Workbench / The Worn Path)**

The practitioner is working in exchange for something: a contract, a benefit arrangement, a formal role inside the Member Circle's governance. Their Zone 2 question is practical: *what state is this community in right now, and what does that indicate about the next intervention?*

Sandman answers:
- Current Ising temperature and direction of movement
- AvalancheHealthScore: are we above the cascade threshold?
- Percolation coverage: what percentage of the community does benefit currently reach?
- Recommended action (from `codetry_integration.py`): add a grain / hold the temperature / wait / deepen the water

The Zone 2 face does not require the community to do anything. The practitioner reads the pile. The practitioner decides. The decision is always human.

**Zone 3 face — the collective's own reading (Greenhouse / The Member Circle)**

The collective running its own data is a different thing from a practitioner consulting with them. The Zone 3 question is: *what is our ledger showing about ourselves?*

Sandman answers:
- Our cascade history: how have we moved through each other over the last season?
- Our alignment state: magnetization, frustration index, which direction are we moving?
- Our percolation map: who is connected to whom, and where does benefit stop reaching?
- Our structural capacity: AvalancheHealthScore, LRT verdict, bootstrap p-value

The Zone 3 face is the community as subject, not object of study. The collective owns the reading. The practitioner may help interpret it, but the data belongs to the room.

---

## What Sandman Reads

Sandman is not a survey tool. It does not ask community members to self-report their alignment. It reads the data streams that already exist in the watershed:

**Helping Hands task completions** — each witnessed task completion is a directed edge: poster → worker → witness. A referral chain is a path through that graph. The cascade depth of a referral is the number of hops from the originating post. The distribution of cascade depths across all events is the sandpile measurement. These are the observed "benefit avalanches" the engine is built to read.

**Community member plan activity** - member activation, benefit draws, renewals, plan tier changes. These are the "spins" in the Ising reading. A cluster of simultaneous activations is a phase transition signal. Long stretches of no activity with sudden activation spikes indicate subcritical accumulation followed by a tipping event.

**Codetry benefit matrices** — JSON documents named by event and community (`data/strawberry_big_event.json` and equivalents). Each matrix is the Codetry audit's output: the community's own vocabulary mapped to the physics inputs. The matrix is the bridge between the community's lived experience and the model's graph.

**XRPL trustlines** — each trustline is a percolation edge. The trust graph built by the community's on-chain connections is the percolation map. Where the graph is connected, benefit can flow. Where it is not, the practitioner can see the structural hole before the community feels it. The `xrpl/trustline.py` module holds this integration (currently stubbed; activated in Layer 5).

**Eave flows** — money moving out of a Community Money Machine to other organizations or purposes. Eave flows are inter-machine connections: when one machine sends to another, that is an edge in the community's economic percolation graph.

**Earth Kit voyage records** — witnessed lifecycle crossings stamped by practitioners using the Earth Kit (`the-earth-kit.md` (archive reference, not in public set)). Each stamp is a grain-level event: a named crossing contributes to the ResilienceIndex term in the community benefit function B(t). A practitioner who has been stamping crossings across a community for years is not tending individual voyages in isolation — they are adding to the pile. The density of stamped crossings in a community's record is one signal for how deep the water is before the avalanche arrives. Where the voyage record is thin — where births went unstamped, apprenticeships unwitnessed, losses unlocated — the ResilienceIndex carries that gap forward as a structural deficit in cascade capacity.

The practitioner does not have to build new data collection. The data is already moving. Sandman reads what the watershed is already saying.

---

## The Layered Architecture

Sandman is built in layers that depend on each other in sequence. The layers are not releases or milestones — they are strata of the platform, each resting on the one below. A layer that is not yet built is still part of the platform. The plan is fixed. The sequence is fixed. The work runs at kitchen table temperature.

**Layer 0 — The Physics Engine (built)**
SOC sandpile simulation, Ising ferromagnetic + spin-glass model, percolation model, scale-free network. Power-law exponent fitting via MLE. KS goodness-of-fit test. The computational core. Every other layer rests on this.

**Layer 1 — Statistical Rigor (in progress)**
Parametric bootstrap GOF (Clauset-Shalizi-Newman 2009). Likelihood Ratio Test (power-law vs. exponential). Spin-glass frustration index. AvalancheHealthScore composite. This is the layer that turns the physics simulation into rigorous statistical inference — the difference between a useful instrument and a well-intentioned approximation.

**Layer 2 — Financial Buckets & Reservoirs**
X-Buckets jar budgeting integrated with Sandman's AvalancheHealthScore. Community Money Machine reservoirs. Eave budgeting as the Zone 0/Zone 1 bridge. Multi-organization stack. This is where the physics reading connects to the financial reality of the machine running underneath the community. A community near criticality with a low Reserve bucket is a different situation than one with the same criticality score and a full Reserve. Layer 2 holds both readings at once.

**Layer 3 — ZK Zone-Project Agents**
Zero-knowledge proof layer for privacy-preserving zone agents. Cap checks and handover-readiness gated by ZK proofs. The Sandman reading is sensitive data — a practitioner who can see the frustration index of a specific subgroup has significant knowledge about specific members. Layer 3 ensures that the measurement can be used without exposing the individuals inside it. Zone agents can prove things about community health without revealing the underlying member graph.

**Layer 5 — XRPL DID + Watershed-Auth**
The `watershed-auth` library packaged and activated. DID three-table model (student/practitioner/community records, self-sovereign). XRPL Storefront/Vault split replacing Stripe. Full trustline activation: the percolation map becomes live on-chain data rather than inferred from application logs. The community holds its own benefit tokens. Sandman's percolation map is the actual on-chain graph, not a model of it.

---

## The Practitioner on a Tuesday Morning

She opens Sandman before the co-op meeting.

She is not checking a dashboard. She is reading a room she cannot yet see — the room she will walk into in two hours, with eleven members, three of whom she knows are in different spin states from last month. The AvalancheHealthScore has been rising since the witnessed task in October. The cascade depth of that event was four hops — further than anything in the previous two years. The LRT verdict is power-law (p = 0.31 on the bootstrap). The community is approaching criticality.

The percolation map shows two nodes that remain isolated — two members whose trustlines don't connect to the main cluster. She knows who they are. She has a name for the structural hole, because they named it together at the last meeting: "the back corner of the greenhouse." The name is theirs. The map just confirmed it.

She decides not to add a grain today. The pile is close to critical. She will hold the temperature, let the meeting run at its own pace, and watch for the natural cascade. If it comes, she will hold the room rather than direct it. If it doesn't, she has three more weeks before tax season, and the Reserve buckets are where they need to be.

This is what the instrument is for.

---

## What Sandman Is Not

**Not a diagnostic label for communities.** The AvalancheHealthScore tells you a community's current phase-space position, not its worth. High-temperature disorder is not failure. Low-temperature coherence is not success. The instrument reads the state. The practitioner decides what to do with it.

**Not a surveillance tool.** Sandman reads patterns in aggregate data that the community is already generating. It does not track individual members in isolation. The Helping Hands task graph shows connection edges, not surveillance logs. The frustration index surfaces structural conflict at the cluster level, not the person level. Layer 3's ZK proofs enforce this boundary technically once that layer is built.

**Not a substitute for the Codetry audit.** A Sandman deployment without the Codetry naming layer is a physics instrument in a room where no one reads physics. The model is real. The names the model uses to surface its findings must come from the community, or the instrument will be read once and ignored.

**Not Zone 1 budgeting.** The Community Money Machine and its bucket flows are Zone 1 instruments — they run at the household and small-business scale. Sandman operates at the Zone 3 collective scale. The bucket flows are an input to Layer 2's financial integration, but the bucket math itself is the Spring's work, not this platform's core.

**Not an intervention engine.** Sandman reads the pile. It does not tip it. The practitioner decides when to add the grain. The grain itself — the invitation, the witnessed task, the conversation — is a human act. The `codetry_integration.py` recommended action text is a signal, not a command. No algorithm replaces the Jiggler arriving at the right amplitude.

**Not a replacement for the Aquifer tools.** The Arc, the Community Money Machine, the monthly bucket entries — these are the watershed's operational memory. Sandman reads from them. It does not replace them. The practitioner who uses both is reading the ledger (Arc) and the temperature (Sandman) at the same time. Different instruments. Same kitchen table.

**AHS_floor — now a quantitative definition.** The spectral floor is not a qualitative band label. AHS_floor is the AHS value at which the empirical effective restore rate α_eff equals the cascade decay rate λ_cascade — the fixed point of the mean-field vessel equation where recovery timescales balance. It is measurable from the τ ratio in vessel experiments B1 and B3. Above it, the community recovers from perturbation; below it, the AHS drifts toward zero regardless of HH activity. The Bubbler's early-warning signal fires when AHS trends toward AHS_floor and the susceptibility-to-AHS ratio is simultaneously rising.

---

## The Activation Sequence

Sandman is a pavilion built between Mays.

The Gyroscope Activation doctrine names the full sequence: build the floor, protect the dependents, activate the remnant, render the field irrelevant. Sandman is the measurement instrument for that sequence at the Zone 3 scale. It tells you:

- Is the floor being built? (percolation coverage improving season over season?)
- Are dependents protected? (Reserve buckets holding? Percolation map reaching isolated nodes?)
- Is the remnant activating? (AvalancheHealthScore rising? Cascade depth increasing? LRT verdict shifting from exponential toward power-law?)
- Is the field becoming less necessary? (Does the community's internal exchange interaction now propagate alignment without an external exciting event supplying the direction?)

The practitioner who reads Sandman regularly is not measuring progress toward a fixed goal. They are watching a system move through its own phase transitions — sometimes warming, sometimes cooling, sometimes sitting at criticality waiting for the grain that is not theirs to place.

The patient work is the work. The instrument helps you stay in contact with it without losing your own axis in the process.

---

## Companion Reading

- `docs/the-sons-and-daughters-of-thunder.md` — the gyroscope frame; Codetry as exchange interaction; the Ising model at the individual level; the annealing problem Sandman is designed to prevent repeating at community scale
- `docs/the-kitchen-table-field.md` — the same mean-field physics at household scale; the three table states (protective drift / collaborative repair / high-temperature chaos) scale directly to Zone 3; the diagnostic question carries without modification
- `docs/the-sucker-fish.md` — the exciting field model; the Jiggler as sandpile practitioner; the difference between an exciting field and a coercive one; the practitioner arriving at the right amplitude
- `docs/the-gyroscope-activation.md` — the full activation sequence; Sandman as measurement instrument for the sequence at Zone 3 scale; the pavilion built between Mays; tax season as the scheduled predation Sandman helps the community prepare for
- `docs/the-shallows.md` — the beaver-pond ecology that Sandman serves; the misfit population; the sucker fish as keystone species; Sandman's cascade measurement as the health indicator for a settled pond
- `docs/shallows-sucker-synthesis.md` — the full ecological argument; dispersal → settlement arc; the six stages; Sandman's percolation map as the connectivity structure that determines whether the settlement phase holds
- `docs/codetry-etymology.md` — the exchange interaction layer Sandman requires; the hempcrete audit before deployment; the community-owned noun as the platform's actual interface; the Codetry benefit matrix as the bridge between the community's vocabulary and the model's graph
- `docs/the-gate.md` — the membrane doctrine; what the percolation holes in Sandman's map reveal about Gate crossings that did not complete; what the frustration index reveals about substitutions that were not honoured
- `the-earth-kit.md` (archive reference, not in public set) — the individual-crossing layer that feeds the community pile; each Earth Kit stamp is the grain-level event that Sandman reads at community scale; the SOC/Sandpile subsection of the Earth Kit names this connection explicitly; a community whose voyage records are thin (unwitnessed births, unstamped apprenticeships, unlocated losses) will show that deficit in the ResilienceIndex term and in reduced cascade depth — the pile cannot steepen if the grains are not being named
- `docs/realitycore.md` — the one-rule physics model that explains why the sandpile builds: each unwitnessed crossing is an oscillation that leaks without a stamp; the slow reference accumulates through named crossings; the Sandman reads the community's accumulated slow reference in aggregate; the cascade is the restore event at community scale
- `docs/codetry-zk-xrpl.md` — the canonical three-pass (Hurd/Lime/Water) social physics doctrine; Grain/Pile role separation as structural physics not policy (and the UI named-tension requirement for the Sandmen dashboard); two-stage SOC avalanche naming authority (Sandman surfaces the statistical candidate; Codetry review makes it operationally valid); re-contextualization cadence and skipped-review recovery; ZK Layer 3 (Noir range proofs; ZK-enforced per-cycle role separation); XRPL Layer 5 (DID anchors proof-of-process; self-custody; three-way hash verify)
- `docs/sandman-function-stacking.md` — the architectural principle beneath the Sandman: function stacking and two-birds-one-stone; how every Helping Hands task, Codetry pass, and AvalancheHealthScore composite serves multiple zones simultaneously; why the effective parameter count stays low and Phase 1 delivers an empirical verdict with almost zero overhead
- `docs/codetry-content-frameworks.md` — Codetry v2's fifth architecture layer (Content Frameworks), sitting alongside the Benefit Engine (Layer 4, this file); Zone 3/Sandmen is named as the designated pilot terrain for a future Content Framework — doctrine only, no schema or UI built against Sandmen yet

---

---

## Using the Sandman — Satellite Instruments

The Sandman's four instruments (AvalancheHealthScore, LRT verdict, Ising temperature, percolation coverage) are documented above. Three satellite files extend them for specific use cases:

- `docs/the-sandman-stress-test.md` — reproducibility testing; how to confirm that the same community input data produces the same AHS and LRT outputs across runs
- `docs/sandman-function-stacking.md` — the architectural principle of function stacking; how every Helping Hands task, Codetry pass, and AHS composite serves multiple zones simultaneously with minimal overhead
- `docs/sandman-gap-analysis.md` — gap identification against the four-instrument rubric; how to read what's structurally missing before the pile matures

**On the observer and the observed.** The four Sandman instruments are designed to be used by practitioners who are *inside* the system they are measuring — not external auditors. This is deliberate, not a limitation. External-only measurement distorts what it measures: a community that is being externally evaluated produces different behavior than one whose members are developing their own perceptual calibration. The Sandman works because the practitioners who apply it are also the ones doing the Helping Hands tasks, naming the crossings, and tending the pile — observation-while-doing, not observation-from-outside. The `measurement-integrity-checklist.md` is the internal perceptual tool that prevents this embedded-observer position from becoming confirmation bias. The two documents are companions: the Sandman provides the structural reading; the checklist prevents the reader from corrupting the reading with motivated perception.

---

*Zone 2 · Zone 3 · The Workbench and the Greenhouse. The Sandman tends the pile at the seam.*

*The practitioner does not control the avalanche. They build the instrument that tells them how close the pile is to the next one — and they tend the water depth so that when the eagle arrives in May, the talons come up short.*
