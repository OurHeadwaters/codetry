# The Cascade Engine

*Doctrine · Headwaters*

**Status:** Built — Python, Sandmen project (`cascade_engine.py`, 531 lines). No TypeScript equivalent yet in this monorepo; the nightly Sandman scheduler calls it via the Python pipeline.

---

## What It Is

The Cascade Engine is the directed acyclic graph (DAG) analytics layer that sits between raw Helping Hands events and the Sandman's community health readings. It builds a graph from a list of normalized community events and computes four physics-inspired metrics that feed the zone views and the Mermaid Engine.

A "cascade" in the Headwaters model is a chain of triggered events: one posted task leads to three completions, which trigger a relational tie, which attracts a new member signup, and so on. That chain is a DAG. The Cascade Engine traces it, measures it, and surfaces the result without exposing raw member identities at the community view.

---

## The Full Chain

```
Helping Hands tasks (raw events)
    → Cascade Engine (builds DAG, computes metrics)
        → Sandman (reads the pile — subcritical vs. criticality)
            → Mermaid Engine (health reading → acoustic SVG score)
                → Museum pieces (XRPL provenance certificate, 50/50 Eave split)
```

The Cascade Engine is the first computation step. Without it, the Sandman has no structured graph to analyze — only a flat list of events.

---

## The Four Metrics

### 1. `cascade_depth(root_id)`
**What it measures:** The longest downstream chain from a root event, inclusive of the root. How many "generations" of benefit propagation the event triggered.

**Physics analogy:** Percolation depth in a sandpile — how far the avalanche reached.

**Feeds:** Sandman sandpile score; Mermaid Engine "cascade depth" acoustic layer (controls the visual depth/layering of the standing wave SVG).

**Returns:** Integer. Root alone = 1. Returns 0 if the event is not in the graph.

---

### 2. `avalanche_size(root_id)`
**What it measures:** Multi-dimensional cascade footprint. BFS from the root across all downstream events, aggregating:
- `credits_moved` — total credits earned in the subtree
- `new_members_signed` — count of `new_member_signup` events
- `relational_ties_formed` — count of `relational_tie_formed` events
- `total` — total event count in subtree (including root)

**Physics analogy:** The multi-dimensional avalanche size in the SOC model. A single grain drop can move a small pile (low total) or trigger a cascade that crosses zone boundaries (high new_members + relational_ties).

**Feeds:** Sandman AvalancheHealthScore.

---

### 3. `hub_load_factor(root_id?)`
**What it measures:** Single-member concentration in a cascade branch or the full graph. Returns 1.0 (perfectly distributed — no hub dominance) → 0.0 (one practitioner drives 100% of events).

**Degradation rule:** Linear from 1.0 at the 40% concentration threshold (`_HUB_CONCENTRATION_THRESHOLD`) to 0.0 at 100% single-practitioner dominance.

**Physics analogy:** Scale-free network hub fragility. A healthy community has many small contributors; a star topology is brittle and extraction-prone. When one practitioner drives more than 40% of a cascade's events, the network has effectively collapsed to a hub-and-spoke model.

**Flag threshold:** `hub_load_factor < 0.6` raises the `hub_flag` in the Zone 2 diagnostic. This is a warning, not a block.

**Called with `root_id`:** measures only the subtree (per-branch analysis, no cross-branch inflation). Called without: whole-graph behavior for backward compatibility.

**Feeds:** Sandman FrustrationIndex (hub concentration is a frustration signal at the community level).

---

### 4. Zone Views: `zone2_diagnostic` / `zone3_reflective`

**Zone 2 — Practitioner diagnostic:**
- Surfaces `practitioner_id` (it's the practitioner's own data)
- Returns: `depth`, `avalanche_size`, `health_score`, `hub_flag`, `hub_load_factor`, `zone_context`
- Health score formula: `0.6 × min(depth / REFERENCE_DEPTH, 1.0) + 0.4 × min(total / graph_size, 1.0)`
- Reference depth: 5 (a cascade reaching 5+ generations is considered high-function)
- This is the practitioner's mirror — how far did your action ripple?

**Zone 3 — Community aggregate:**
- No raw member IDs exposed
- Aggregates across multiple cascades for community-scale view
- The surface Brett's tenants or a co-op's members see — pattern without individual exposure

---

## Governance Rules

**Cycle detection:** The graph validates as a DAG via Kahn's topological sort on construction. A `CyclicCascadeError` is raised immediately if any cycle is found — circular event dependencies are a data integrity error, not a valid community pattern.

**Rejection friction:** `rejection_friction_score()` tracks governance friction from Cap enforcement rejections (`cap_enforcement_rejection` event type). High rejection friction alongside low hub_load_factor is the signature of a community under extraction pressure — one practitioner driving most activity and being blocked repeatedly by governance caps.

**Privacy boundary:** Zone 2 receives `practitioner_id` (own data). Zone 3 receives aggregated metrics with no raw identifiers. This boundary is enforced at the view layer, not the graph layer.

---

## Architecture Notes

- Lives in the **Sandmen Python project**, not this monorepo. File: `cascade_engine.py`.
- Called by the Sandmen nightly pipeline; results feed into `sandman_nightly_runs` table in this repo's DB via the API server's Sandman routes.
- No TypeScript equivalent exists yet. If the nightly computation needs to move server-side, port the four metric functions — the math is straightforward BFS/DFS with simple accumulators.
- The `_HUB_CONCENTRATION_THRESHOLD` (0.40) and `_REFERENCE_DEPTH` (5) are tuning constants; changing them shifts what the Sandman considers "healthy." Any change must be accompanied by a doctrine note explaining the rationale.

---

## Companion Doctrine

- `the-sandman.md` (archive reference, not in public set) — reads the community pile; four instruments (sandpile cascade reach, Ising alignment, power-law structural capacity, percolation map)
- `docs/the-mermaid-engine.md` — translates Sandman health readings into standing wave SVGs; cascade_depth is one of the four acoustic parameters
- `docs/community-well-guidelines-v1.md` — the distribution layer that Sandman health scores gate
- `the-gatehouse.md` (archive reference, not in public set) — the identity layer whose member enrollment events feed the cascade graph
