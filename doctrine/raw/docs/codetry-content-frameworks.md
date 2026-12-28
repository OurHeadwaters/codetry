# Codetry v2 — Content Frameworks

*Written July 2026. Doctrine only — no implementation. This file names the fifth layer added to the Codetry architecture and the pilot terrain designated for it. Read `docs/codetry-etymology.md` and `the-codetry-kit-frame.md` (archive reference, not in public set) first — Content Frameworks is Codetry's naming discipline applied to a new kind of ledger, not a new discipline.*

---

## The Name

Content Frameworks: a versioned, community-owned ledger of the sources, taxonomies, and tone a community trusts — held alongside its vocabulary, not inside a vendor's model.

A community that adopts a digital tool usually inherits someone else's judgment about which facts matter, how they are organized, and what tone they should be delivered in. That inherited judgment arrives silently — bundled into the product, invisible until it produces an answer that does not sound like anyone at the kitchen table. Content Frameworks is the Codetry answer: the community names its own sources, its own categories, and its own voice, once, as a ledger it owns — the same way it already names its own vocabulary.

Codetry's central thesis carries over exactly: *if the community's words survive, the community can govern itself in its own terms. If the words drift, governance ends up being conducted in someone else's language.* Content Frameworks extends that thesis from single terms to whole bodies of source material — the facts a community reaches for, not just the words it uses to describe them.

---

## What This Is Not

Content Frameworks is not:

- **A replacement for Vocabulary Ledgers.** It extends them — a Content Framework's tone component explicitly references the community's existing Vocabulary Ledger rather than inventing a parallel standard. It does not duplicate or replace the work of naming terms.
- **An unbounded internet search or AI hallucination engine.** Every piece of gathered material must come from a source the community has explicitly named on its own trusted-sources list. If a source is not on the list, it does not enter the loop.
- **A way for the system to author safety-critical or value-laden content on its own authority.** The human-review step is a hard boundary, not a soft recommendation — the system gathers, structures, and adapts presentation; the community decides what publishes.
- **A shared cross-community service.** Each community's Content Framework is a private, versioned ledger held under its own tenant — never one framework serving multiple communities.
- **A lighter-weight or "good enough" version of the loop that skips human review.** A framework that gathers and structures but never reaches review has not run Content Frameworks — it is an unreviewed content pipeline wearing the framework's name.

---

## Where It Sits — The Fifth Layer

Codetry's architecture is five layers now, not four. Content Frameworks is additive — it does not change what the first four layers do, and every rule that governed them still applies unchanged.

**Layer 1 — Zones (Z0–Z5 + Aquifer).** The load-bearing proximity/trust/capital model. In Headwaters this is the six activity zones plus the Aquifer substrate (internal project notes (not in public set) § The Zone Map). Content Frameworks does not add a zone — it is data that a Content Framework's *governing* zone owns, the same way a Community Money Machine is owned by the zone that runs it.

**Layer 2 — Vocabulary Ledgers.** First-class, versioned, community-owned ledgers of preferred terms, tone, reading level, and cultural framing. This is the Gate's Mappings/Substitutions/Refused structure (`docs/the-gate.md`) applied to a community's own words. A Content Framework's "framing and tone guidelines" component (below) explicitly extends the Vocabulary Ledger — it does not duplicate it.

**Layer 3 — Gate (Interoperability Layer).** Machine-to-machine, scoped, fail-closed read access between trusted projects, governed by the Eave Rule (no mixing private and community data without named ceremony). Any future Content Framework tooling that needs to read a sibling project's sources or hand vocabulary across a project boundary is a Gate crossing, not a shortcut around one. See `gate-overview.md` (archive reference, not in public set).

**Layer 4 — Benefit Engine.** The Sandman's physics instruments (sandpile, Ising/spin-glass, percolation, scale-free networks) that read whether a community is near a healthy critical point. See `the-sandman.md` (archive reference, not in public set). Content Frameworks and the Benefit Engine are different layers reading different things — the Benefit Engine reads a community's *relational* structure; a Content Framework holds a community's *source-of-truth* structure. They can inform each other (a community whose Content Framework review cadence has gone quiet is a Sandman-legible signal, the same way an unstamped crossing is), but neither layer subsumes the other.

**Layer 5 (new) — Content Frameworks.** Optional, versioned, community-owned ledgers that let a system gather, organize, and present information from sources a community already trusts — adapted into that community's language, climate, seasonal realities, and values. Detailed below.

The insertion point is deliberate: Content Frameworks sits *after* the Gate and the Benefit Engine, not before them, because it depends on both. It uses the Gate's fail-closed, named-crossing discipline for any external source material that enters a tenant's ledger, and it inherits the same tenant-isolation rule the Benefit Engine already respects (a community's Content Framework is exactly as private as its benefit matrix).

---

## The Five Components

Every Content Framework is a single versioned ledger with five named components. None is optional within a framework that exists — a framework missing one of these five is not yet a framework, it is a source list.

**1. Trusted sources.** A list of public, non-paywalled URLs or documented references the community has chosen as its ground truth. Not "the internet" — a named, bounded, community-approved list. The list itself is the first act of sovereignty: choosing what counts as a source is a governance decision, not a technical default.

**2. Core taxonomies / categories.** The domain-relevant categories the community organizes its material by — food, water, shelter, medical, seasonal logic, or whatever the domain requires. The taxonomy is what lets gathered material be filed somewhere legible to the community, instead of arriving as an undifferentiated wall of text.

**3. Framing and tone guidelines.** How gathered material should sound once it is presented back to the community — plain not alarmist, practitioner not clinical, warm not corporate, or whatever register the community has already established. This component explicitly references or extends the community's existing Vocabulary Ledger (Layer 2) rather than inventing a parallel tone standard.

**4. Seasonal / environmental logic templates (optional).** Where relevant, the framework can hold seasonal or environmental patterns specific to the community's terrain — a northern Ontario community's "what to expect in March" is not the same content as a coastal community's. Optional because not every domain has a seasonal dimension; named as its own component because when it applies, it changes what "correct" output looks like.

**5. Governance rules for verification and updates.** Who may add a source, who reviews a gathered draft before it publishes, and how often the framework itself gets re-checked for drift. A Content Framework without governance rules is a ledger that can rot silently — the same failure mode the Gate's knowledge-keeper requirement (`docs/the-gate.md`) exists to prevent for vocabulary.

---

## The Loop: Gather → Structure → Adapt Voice → Human Review

Every Content Framework in use runs the same four-move loop. The loop is fixed; only the source material and the community's own framework components change what flows through it.

**1. Gather.** The system pulls relevant material from the community's own named, trusted sources — never from an unbounded search of "the internet," never from sources the community has not put on its own list. If a source is not in the framework, it does not enter the gather step, full stop.

*Worked example (Zone 3 / Sandmen pilot terrain):* A Sandmen Content Framework's trusted-sources list names, among others, the regional health unit's winter-preparedness page, a local co-op's harvesting and food-storage guide, and an elder knowledge archive the community itself curated and approved. When a member asks a seasonal-readiness question, the gather step pulls only from that named list — not a general web search, and not a health unit page the community has not vetted, even if it would return a plausible-sounding answer. A trusted source going stale or offline is a governance event (component 5), not a reason to quietly widen the gather list.

**2. Structure.** The gathered material is organized against the framework's core taxonomy. This is filing, not authoring — the system is sorting what a trusted source already said into categories the community already named, with source citations preserved and always surfaced. Nothing is invented at this step; everything gathered can be traced back to where it came from.

*Worked example:* The Sandmen taxonomy includes a "snow melt collection" category alongside food, water, shelter, and medical. Material gathered from the health unit page and the co-op guide about catching and storing spring runoff is filed under that category, each fact still carrying its source citation — the health unit's freeze-thaw safety note stays attached to the health unit, the co-op's collection-volume guidance stays attached to the co-op. Structure never merges two sources' claims into one uncredited statement.

**3. Adapt voice.** The structured material is rewritten into the community's own framing and tone, drawing on the Content Framework's tone guidelines and the community's Vocabulary Ledger. This is where the system stops sounding like a generic tool and starts sounding like it was written by and for that specific community — their weather, their facts, their words. Adapting voice is not the same as adapting substance: the underlying facts and their sources do not change; only the presentation does.

*Worked example — before/after:* Before (raw, clinical source language): *"Boil water advisories should be observed following freeze-thaw cycles due to potential contamination of surface water sources."* After (adapted to the Sandmen framework's practitioner, plain-spoken tone): *"Once the melt starts moving, boil your water before drinking it — freeze-thaw shakes loose things you don't want in the pot."* The underlying claim and its source citation are unchanged; only the register moved, from clinical to kitchen-table.

**4. Human review.** Nothing generated by the first three moves publishes without the community's review and approval. This is the hard boundary, not a soft recommendation: the system never authors safety-critical or value-laden content on its own authority. It gathers, structures, and adapts presentation. The community decides what is true enough, complete enough, and theirs enough to publish. This is the same human-in-the-loop discipline the Kit Frame requires at Step 3 (Hold Both States) and the same discipline the Ethos Gate (`the-ethos-gate.md` (archive reference, not in public set)) applies to AI-drafted content generally — Content Frameworks is a second, source-material-specific application of a principle this repo already holds elsewhere.

*Worked example:* A Sandmen practitioner reviewing the drafted "snow melt collection" entry on a review dashboard has three options — approve, edit, or reject — and a required reviewer note field that cannot be left blank regardless of which option is chosen. Approve publishes the entry as drafted; edit lets the practitioner correct the adapted-voice pass before it goes live (the source citations travel with the edit, untouched); reject sends the entry back to Gather with the reviewer's note attached, so the next pass knows what was wrong. Nothing reaches a community member's screen without one of these three human decisions recorded against it.

If any one of the four moves is skipped, the loop has not run. A pipeline that gathers and structures material but never routes it through a recorded human decision is not a lighter, faster Content Framework — it is an unreviewed content pipeline wearing the framework's name, and it does not belong in this system.

---

## The Unchanged Six-Step Methodology

Content Frameworks does not add a step to the Codetry methodology and does not change the order of the existing six. It is folded into Step 4, exactly where the vocabulary ledger already lived:

1. **Discovery** — listening, context gathering, problem identification.
2. **Naming & Scope** — precise naming, Both-States testing, clear boundaries.
3. **Structure** — zone mapping, ledger design, taxonomy.
4. **Vocabulary & Framing** — building or applying the vocabulary ledger *and, where relevant, a Content Framework.* A Content Framework is not a seventh step bolted on afterward — it is what "framing" already meant at Step 4, extended to cover source material as well as terms.
5. **Build & Test** — iterative development with community feedback and Both-States checks.
6. **Transfer & Ownership** — the community takes full ownership; a replication guide is created.

A Codetry engagement can complete all six steps without ever touching a Content Framework — frameworks are optional. Core Codetry (Zones, Vocabulary Ledgers, the Gate, the Benefit Engine) is a complete methodology on its own. Content Frameworks is available at Step 4 for communities whose problem is source material, not for communities whose problem is naming alone.

---

## Zone 3 / Sandmen — The Designated Pilot

**Zone 3 (Greenhouse / The Member Circle), specifically the Sandmen practitioner terrain (`the-sandman.md` (archive reference, not in public set)), is the designated pilot for Content Frameworks.**

This is a naming decision only. No Content Framework schema, ledger table, gather pipeline, or UI exists yet for Sandmen or any other Zone. Nothing in this document authorizes building one. The reasons Zone 3 was chosen as the pilot terrain, for when that build work is eventually scoped:

- The Sandman already reads community-scale data (benefit matrices, Helping Hands cascades, percolation maps) and already depends on the community's own vocabulary crossing the Gate cleanly (`the-sandman.md` (archive reference, not in public set) § Codetry's Role) — the practitioner terrain already has a working Codetry audit discipline (Hurd/Lime/Water) that a Content Framework's governance-rules component would extend naturally rather than invent from scratch.
- Zone 3's Member Circle terrain is exactly the shape Content Frameworks was designed for: a bounded, self-governing community that already curates its own trusted sources informally (grant listings, seasonal preparedness facts, mutual-aid referral norms) and would benefit from making that curation a named, versioned ledger instead of tribal knowledge held by whichever practitioner is in the room.
- The Sandpile/Ising/percolation instruments in Layer 4 give a pilot a way to observe, later, whether a Content Framework's review cadence correlates with community criticality readings — a research question worth having a live pilot in place to eventually ask, not a claim this document is making now.

Any actual implementation — schema, ledger tables, gather jobs, review UI, or Sandmen-specific taxonomy — is explicitly out of scope for this doctrine and must be scoped as its own build task before any code is written.

---

## How the Layers Work Together — Two Worked Examples

**Standby Supplies for a new community.** Core Codetry runs the intake, maps the community onto zones, and builds its vocabulary ledger. A Content Framework is added: the community's 10–20 trusted sources plus seasonal logic for their region. The agent gathers from those sources, structures the material against the taxonomy, and adapts voice using the vocabulary ledger. The community reviews and owns the final ledger before anything is published.

**Weather / seasonal awareness tool.** The community defines trusted data sources — raw observations, not alarmist interfaces. The framework holds seasonal norms and practical regional implications. The system pulls the underlying data but presents it in the community's own vocabulary and framing. The output reads as grounded and useful rather than catastrophizing, because the tone guideline came from the community, not from whatever register the underlying data source happened to use.

---

## Implementation Notes (For When This Is Ever Built)

These are the constraints any future Content Framework implementation must respect — named here so a future build task inherits them rather than re-deriving them:

- **The Eave Rule applies without exception.** No mixing of private household data with community-level Content Framework data without an explicit, named ceremony crossing the Gate.
- **Full community ownership at handoff.** Code, data, documentation, and domain must be fully ownable by the community at the end of any engagement that builds one — the same Transfer & Ownership standard (Step 6) that governs every other Codetry deliverable.
- **Tenant isolation, not a shared framework.** Content Frameworks are stored as versioned JSON ledgers under their own tenant, using the same `tenantSlug` / multi-tenancy pattern already established for white-label tenant config (`technical-conventions.md` (archive reference, not in public set) § the tenant white-label engine, if built) — never as one shared framework serving multiple communities.
- **Source citations are never optional.** Any output drawing on external material must surface where that material came from, every time.
- **Both-States testing at every major decision point** — the same standing Codetry discipline named in `the-codetry-kit-frame.md` (archive reference, not in public set) Step 3, applied here to framework design decisions as much as to any other kit.

---

## Eave Rule Ceremonies for Content Frameworks

*Doctrine only — this section names the shape of a required ceremony. It does not implement one. No middleware, route, or database trigger for this ceremony exists today, and none is authorized by this section.*

"The Eave Rule applies without exception" (above) is a one-line rule. This section says what satisfying it actually looks like when a Content Framework's gather step needs to reach across a private/community boundary — for example, pulling household-level data into a community-level framework, or handing framework material (sources, taxonomy, drafted material) to a sibling project.

A Content-Frameworks Eave Rule ceremony has two required parts, both of which must be present:

1. **A Gate crossing.** Any such reach across the boundary is a crossing of the Gate (`docs/the-gate.md`), engineered per the three-route, fail-closed, logged pattern described in `gate-overview.md` (archive reference, not in public set) — a named route, a dedicated revocable credential, and a log line recording the crossing. Nothing about a Content Framework exempts it from this pattern; it is a Gate crossing like any other, not a special case that gets to skip the membrane.
2. **An explicit, recorded approval step.** The crossing additionally requires its own named, recorded approval — distinct from, and in addition to, the loop's existing human-review step (move 4 of Gather → Structure → Adapt Voice → Human Review, above). Human review approves *what publishes*; the Eave Rule ceremony approves *that a boundary was crossed at all* to get the material in the first place. A steward can approve a drafted entry for publication without ever having approved the boundary-crossing that fed it — the two approvals answer different questions and neither substitutes for the other.

This ceremony requirement is **additive**, not a replacement. A Content Framework whose gather step never reaches across a private/community boundary needs only the ordinary four-move loop's human review — no separate ceremony is triggered. The ceremony applies specifically to the boundary-crossing act itself, exactly as `eave-entry.md` (archive reference, not in public set) frames the Eave: a named, visible choice made before value (here, data) flows outward, not a general audit of everything a framework does.

This is consistent with the Eave Entry doctrine's underlying test (`eave-entry.md` (archive reference, not in public set)): an unnamed crossing looks like an ordinary gather step but functions as drainage — data quietly widening past the boundary the community set. Naming the crossing and recording its approval is what keeps the crossing a gate rather than a hole in the membrane.

*Worked example (Zone 3 / Sandmen pilot terrain):* A Sandmen Content Framework's gather step is building a community-level "seasonal readiness" entry and wants to enrich it with a household's Helping Hands history — for instance, noting that several households in the community have recently requested firewood-splitting or snow-clearing help, as a signal that the community-level entry should say more about cold-snap readiness this year. Helping Hands history is private/household-level data (Layer 1's Zone boundary); the seasonal-readiness entry is community-level Content Framework material. Reaching from one to the other is exactly the boundary crossing this section names, so it cannot happen as a quiet extra query inside the ordinary gather step.

What the ceremony looks like for this specific case:

1. **The Gate crossing.** The gather step does not read the Helping Hands table directly. It calls a named Gate route — something like a `helping-hands-summary` route, scoped to return only aggregate, de-identified counts (e.g. "N requests for cold-weather tasks in the last 30 days"), never a household's name or address — using a dedicated, revocable credential issued for this purpose (the same three-route, fail-closed, logged pattern as any other Gate crossing in `gate-overview.md` (archive reference, not in public set)). The crossing is logged: which route, which credential, what scope of data returned, when.
2. **The recorded approval.** Before that aggregate signal is allowed to feed the seasonal-readiness entry at all, a Sandmen practitioner with the standing to approve boundary crossings must record an explicit approval for the crossing itself — a decision such as "yes, aggregate cold-weather-task counts may inform this season's community readiness material," logged separately from and prior to whatever human-review decision later approves the drafted entry for publication. If that approval is missing, the aggregate signal does not enter the gather step, regardless of how useful it would be.

Only after both parts are satisfied — the logged Gate crossing and the separate recorded approval — does the aggregate Helping Hands signal become material the gather step is allowed to fold into the community-level entry. The entry then still proceeds through the ordinary four-move loop (structure, adapt voice, human review) like any other gathered material; the ceremony governs how the material was allowed to arrive, not what happens to it once it has.

Any actual implementation of this ceremony — a database record, an approval UI, an audit trail — is out of scope here and must be scoped as its own build task, the same as every other piece of Content Frameworks named in this document.

---

## The Goal

Make the tool feel like it was written by and for the specific community using it — their weather, their facts, their words — without the system ever claiming authorship over anything safety-critical or value-laden. The system gathers, structures, and adapts presentation. The community names its sources, holds the taxonomy, sets the tone, and gives final approval. Sovereignty is preserved because the corpus the community owns — its Vocabulary Ledger and now its Content Framework — is the riverbed. Whatever gathers and adapts it is the water; it can be swapped without the community losing what it built (`docs/the-learning-loop.md`).

---

## Related Doctrine

- `docs/codetry-etymology.md` — CODE+TRY, the craft suffix, the naming discipline Content Frameworks extends from terms to source material.
- `the-codetry-kit-frame.md` (archive reference, not in public set) — the six-step meta-doctrine for building any kit; Content Frameworks' gather→structure→adapt→review loop is this frame's Hold-Both-States (Step 3) and Pass-It-On (Step 6) disciplines applied to a source-material ledger.
- `docs/the-gate.md` and `gate-overview.md` (archive reference, not in public set) — the membrane doctrine and its engineering pattern; any Content Framework source material crossing a project boundary is a Gate crossing. See § Eave Rule Ceremonies for Content Frameworks above for what a named ceremony looks like in this specific context.
- `eave-entry.md` (archive reference, not in public set) — the Eave Rule's underlying doctrine on named, visible crossings vs. unnamed drainage; the Content-Frameworks ceremony (above) is this doctrine applied to a framework's boundary-crossing gather step.
- `the-sandman.md` (archive reference, not in public set) — the Benefit Engine (Layer 4); Zone 3/Sandmen is the designated Content Frameworks pilot terrain named above.
- `the-ethos-gate.md` (archive reference, not in public set) — the sibling human-in-the-loop pattern for AI-drafted content; Content Frameworks' human-review step is a second application of the same principle to gathered source material rather than steward-authored drafts.
- `docs/the-learning-loop.md` — the sovereignty test (corpus is the riverbed, the model is the water) that Content Frameworks must pass the same way the Vocabulary Ledger already does.
- `zone3-sandmen-content-frameworks-pilot-scoping.md` (archive reference, not in public set) — the pilot scoping note: maps the five components and the gather/structure/adapt/review loop onto the Sandmen terrain concretely, names where a Gate crossing applies, and lists the honest not-yet-built gaps. Read before scoping any actual build task for the Zone 3/Sandmen pilot named above.
