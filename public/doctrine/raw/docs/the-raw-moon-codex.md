# The Raw Moon Codex — Across the 7th Universe

*Doctrine · Headwaters*

*Written July 2026. The Compass's Sky Map evolves from six constellations into a single living moon. Same six zones, same teacher lineage, a different metaphor: water and earth instead of stars and lines.*

**Evidence status:** The Raw Moon is a product visualization and local teaching
metaphor. It is not a cosmological model. Its imagery does not establish that
Headwaters structures share astrophysical mechanisms.

---

## The Claim

The old Sky Map read the watershed as a night sky — six constellations, one per zone, connected by a cosmic web of crossing filaments. It worked, but a sky is fixed. Stars don't grow when you add a new one; a constellation you draw tonight looks the same as the constellation from a thousand years ago.

The watershed is not fixed. It grows every time a steward names a teacher, claims a framework, or crosses a checkpoint. It needed a metaphor that grows with it. The moon does — craters widen, terrain rises, daughter bodies calve off and drift. **The Raw Moon Codex** replaces the night sky with a single living moon that starts bare and visibly thickens as the watershed is used.

This is an evolution, not a replacement of doctrine. The comparisons in
`docs/cosmological-isomorphisms.md` are bounded teaching analogies, not claims
that the Aquifer is dark energy or dark matter, that the zones are a cosmic web,
or that lineage literally redshifts. The Raw Moon Codex is the *skin* those
local comparisons wear on the Compass's home screen.

---

## The Moon

The moon starts **bare and gray** — an untouched sphere, no water, no gates, no growth. It is the state of a steward who has not yet named anyone.

**Jack Spirko's crater** is the largest feature on the moon from the very first render, glowing strawberry-pink at all times: the source spring. It does not wait for input, because a spring does not wait to be discovered — it is already there, the origin the rest of the terrain drinks from. Every other feature on the moon is downstream of this crater in the same sense every zone is downstream of the Aquifer.

The six zones become six **named terrain regions**, arranged in a ring around the crater — not scattered across a flat sky, but sitting on the curved surface of one body, all visibly connected to the same source.

---

## Region Map — Zone → Element → Metaphor Role

| Zone | Region name | Metaphor role | Why |
|---|---|---|---|
| **0** Saltbox · The Homestone | **Keeper's Quest** | Earth & Bridges | Zone 0 is grounded, physical, load-bearing — the household is the bridge every other zone crosses back to. |
| **1** Kitchen Table · The Spring | **Learning Eave** (houses the Strong and Free Kit) | Shelters & Banks | Zone 1 is where money is sheltered and budgeted — a bank is a kind of eave. |
| **2** Workbench · The Worn Path | **Keeper's Kit** | Gates & Dams | Zone 2 is exchange-for-money, contract work — a gate that controls what flow crosses in exchange for what flows out. |
| **3** Greenhouse · The Member Circle | **Sovereign Bubbles** | Oxygen | Zone 3 is where a person belongs and pools resources — the private, breathable space of a Sovereign Bubble lives here. |
| **4** The Clearing · The Market Square | **Earth Kit** | Time & Evolution | Zone 4 is the gathering ground where generational handoff and public record happen over time. |
| **5** The Edge · Studio & Long View | **Codetry** | Water | Zone 5 is where new things are made — Codetry is the flowing operating discipline that carries a project from name to handoff, the water that moves through every build. |
| **Aquifer** *(substrate, not a numbered zone)* | **Helping Hands + Zone Engines + Codetry Primitives + Decoratives** | Wild & Volunteer Layer | Unclaimed, self-organizing terrain — visible as the faint dust of background stars behind the moon, never a claimable region itself. |

This mapping is interpretive, not load-bearing doctrine on its own — it is a skin decision, made so the moon's regions have names a returning steward will recognize from the rest of the ecosystem. If a future doctrine renames one of these named instruments, update this table, not the underlying zone-to-cluster logic in `compass-data.ts` (which is unchanged).

---

## Growth

A region starts **bare gray** — flat, textureless, unglowing. Each teacher a steward names in that zone's cluster (see `matchCluster`/`CLUSTER_TO_ZONE` in `compass-data.ts`) is one grain of terrain. As grains accumulate, the region's terrain patch visibly widens and brightens, and a brief pulse ring confirms the moment a new teacher lands — the same instant the moon grew.

This is the same underlying data the old Sky Map used (`entries` prop, unchanged). Only the skin reads it differently: instead of drawing a new star in a constellation, the moon widens a crater.

## Collisions

When more than one steward's compass shares the same teacher (the old "shared star," `getOverlapCount >= 4`), the old Sky Map drew a dashed containment ring — a static marker. The Raw Moon Codex reads the same signal as **root-like decision-tree branches**: thin glowing forks radiating from the shared point, because a shared teacher is not a conflict to fence off, it's a junction where two paths joined. Nothing in this system treats convergence as an error state.

## Seeding

Small **daughter moons** drift slowly away from the main body, tethered by thin water-root threads. They represent replication — the watershed's own pattern (a Community Money Machine, a Kit, a Zone) being seeded into a new context that is still connected to, but no longer identical with, the source. They are decorative, not claimable, and always present regardless of entries — the watershed replicates itself continuously, not only when a steward acts.

## The 7D Layer

A togglable **7D view** surrounds the moon with a soft seven-pointed aurora and surfaces the **Seven Wonders of the Strawberry Moon** — a sacred/planetary-stewardship layer sitting above the six zones and the Aquifer, same relationship the numbered zones have to the Aquifer substrate: not a zone, an orienting frame around all of them.

Each Wonder is rendered with a simple, tasteful motif drawn from an authentic artistic tradition of its historical region — representative gestures, not an attempt at a cultural-encyclopedia feature:

| Wonder | Region traditions referenced |
|---|---|
| Great Pyramid of Giza | Ancient Egyptian + Nubian + Berber sacred geometry |
| Hanging Gardens of Babylon | Sumerian + Assyrian + Kurdish weaving patterns |
| Statue of Zeus at Olympia | Minoan + Classical Greek + Indigenous Greek folk art |
| Temple of Artemis at Ephesus | Hittite + Anatolian + Kurdish layered patterns |
| Mausoleum at Halicarnassus | Carian + Lycian + Turkish Indigenous patterns |
| Colossus of Rhodes | Rhodian + Aegean Island folk art |
| Lighthouse of Alexandria | Ancient Egyptian + Coptic + Bedouin patterns |

With 7D active, the Wonders read more vibrant and the aurora brightens — the same "more prominent when the deeper layer is engaged" behaviour the Compass already uses elsewhere (e.g. cosmic-web filaments brightening on hover).

---

## What Carries Over Unchanged

- **Teacher stars** (now craterlet clusters) and **lineage arcs** — same `computePersonalStars`, same case-insensitive `learnedFrom` resolution. Lineage is shown as a path of influence; the redshift comparison in `docs/cosmological-isomorphisms.md` is a visual analogy, not a measure of fidelity.
- **Hover/tap region interaction** — same `hoveredZone`/`touchedZone`/`activeZone` state machine.
- **Reduced-motion and coarse-pointer handling** — animations and drift freeze under `prefers-reduced-motion: reduce`; void-region labels gate to tap on coarse pointers exactly as before.
- **Legend dismiss-once** — same `localStorage` pattern, new storage key so returning stewards see the new skin's one-time orientation card.
- **The Aquifer framing** — background dust field, "the substrate that sustains cycling without appearing in any zone," unchanged in substance, only relabeled as the Wild & Volunteer Layer's visible dust.

## Companion Reading

- `docs/cosmological-isomorphisms.md` — bounded structural comparisons this skin may evoke; read as local interpretation, not as physics that the Raw Moon implements.
- `the-sovereign-bubble.md` (archive reference, not in public set) — doctrine for the Oxygen region (Zone 3).
- `the-codetry-kit-frame.md` (archive reference, not in public set), `docs/codetry-etymology.md`, `codetry-playbook.md` (archive reference, not in public set) — doctrine for the Water region (Zone 5, Codetry).
- `the-earth-kit.md` (archive reference, not in public set) — doctrine for the Time & Evolution region (Zone 4).
- `the-keepers-kit.md` (archive reference, not in public set) — doctrine for the Gates & Dams region (Zone 2).
- `docs/the-invisible-halo.md` — the dark-matter framing behind the Wild & Volunteer Layer's unclaimed terrain.

---

*Same watershed. Same six zones. The sky became a moon because a moon can grow, and this system is not finished growing.*
