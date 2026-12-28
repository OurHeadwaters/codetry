# Gate Compute Efficiency — Architectural Position

*Written August 2026. This document makes the case that a consent-gate-first architecture changes the compute and energy profile of downstream AI systems — not by magic, but structurally, and at a scale that matters. The argument is layered: some effects are small and local; others are large and depend on adoption depth. Both are named honestly.*

*Companion documents: `docs/the-gate.md` (doctrine), `gate-overview.md` (archive reference, not in public set) (engineering implementation), `licensing-market-briefs.md` (archive reference, not in public set) § Market 4 (procurement framing for this argument), `docs/gate-resilience-degraded-mode.md` (the complementary argument about Gate behavior when large AI systems are unavailable), and `docs/aquifer-energy-source.md` (the governing doctrine for allocation, authorization, reuse, assay, and stopping).*

> This document remains a measurement and architectural argument. It does not by itself establish production energy savings.

---

## Gate Overhead

The Gate itself adds compute on every crossing. This is the honest starting point: the architecture is not free.

A consented Gate crossing requires:

- Validating the sealed consent token and checking revocation status
- Resolving the request against the personal format signature
- Enforcing the fail-closed key middleware and rate-limit check
- Writing the crossing provenance record and (where applicable) triggering the Eave entry

This is classical software work — policy evaluation, cryptographic hash comparison, a small number of database writes. It is far cheaper per interaction than a single inference call to a large language model. As a fraction of the total compute cost of a personal AI interaction, the Gate's overhead is a rounding error in the upward direction.

Named clearly so it is not obscured: the Gate costs something. What follows is the argument that it prevents much more than it costs.

---

## Training Compute Suppression

Training is currently the largest single energy consumer in the AI stack. Large foundation models are trained on raw or near-raw personal signal at population scale — behavioral streams, interaction histories, preference traces — because the economic logic of the current architecture rewards it. More data, better models, captured competitive advantage.

The Gate changes that economic logic structurally.

If a consented Gate crossing is required before any personal representation reaches a model — and if that requirement is enforced architecturally rather than by policy — then the training dataset available to a downstream model is bounded by what has been consented through named crossings. Raw personal streams are not available to the training pipeline, not because the policy says they should not be, but because the architecture does not produce them in a usable form without a Gate event.

The economic rationale for hoarding raw personal data at scale shrinks in proportion to how widely the Gate requirement is adopted. If hoarding the data produces no training-pipeline value because the architecture never yields a usable representation from un-gated input, the incentive to build and run the data-hoarding infrastructure weakens. Training compute spent on un-gated personal signals would be training on noise.

This is the largest potential lever in the compute efficiency argument. It is also the most adoption-dependent — see the Honest Caveats section.

---

## Inference Loop Collapse

When a model receives thin, decontextualized personal residue — the kind of representation that falls out of a system without a consent gate — it compensates by iterating. Speculative tool calls. Clarification loops. Hallucination-correction passes. Back-and-forth exchanges that burn inference cycles trying to reconstruct context the model was never given.

When a model receives a purpose-limited, already-constituted representation — the output of a consented Gate crossing that has already resolved the person's meaning carriers into a named, scoped routing output — the speculative iteration is unnecessary. The model does not need to guess what the person means. The Gate crossing already produced that output, with the person's consent, for this specific authorized use.

The inference loop collapse is not a marginal improvement. It is a structural change. The difference between "model receives raw behavioral stream and iterates to interpretation" and "model receives constituted, consented context and executes" is not a 10% reduction in inference calls. In systems where the clarification loop dominates the interaction cost — which is common in personal-context-heavy use cases — it is a qualitative change in compute load.

This effect is present even at low adoption depth, because it operates at the level of individual interactions rather than requiring aggregate adoption.

---

## Model-Size Arms Race Reversal

One of the structural pressures driving the growth of large language model parameter counts is missing personal context. When a model does not have a person's actual meaning structure — their vocabulary, their community language, their format signatures — it compensates with scale. A large enough model, trained on enough population-level data, can statistically approximate personal context for many users well enough to be useful. The approximation is expensive, both in training compute and in inference cost.

A smaller model that receives constituted, person-resolved context through a Gate crossing does not need to approximate. It has the actual mapping. The scaling pressure that pushes foundation models larger is partly a proxy for the missing personal context layer.

This is a structural claim, not a performance benchmark. It does not assert that the Gate alone collapses model sizes — other forces drive scale too. It asserts that one meaningful driver of the arms race toward ever-larger models is the absence of a structural personal-context layer, and that the Gate addresses that driver directly.

As autonomous agent systems proliferate and the cost of per-agent inference becomes visible at the fleet level, the pressure toward right-sized models with genuine personal context becomes a practical procurement concern, not just an architectural preference.

---

## Agent Proliferation Multiplier

The efficiency arguments above compound as autonomous agents scale.

A single human user interacting with an AI system produces one interaction stream. An autonomous agent acting on that person's behalf — managing their calendar, drafting their communications, routing their health information, making decisions in their name — may produce hundreds or thousands of inference calls per day, many of them speculative, many of them redundant, because the agent is operating with the same thin context problem the human-facing model has.

As agent fleets grow, the unconstrained inference cost scales with fleet size. An agent that cannot access constituted personal context iterates expensively. An agent that receives a Gate-crossed, purpose-limited representation for each authorized task does less speculative computation, does it more accurately, and does not re-derive context it was already given.

The compute savings from inference loop collapse, multiplied across an agent fleet operating continuously, are not a rounding error. They are a meaningful fraction of the total inference budget for any organization running autonomous agents at scale. This makes the compute efficiency argument time-sensitive: the proliferation of agent systems is already underway, and the inefficiency of the current personal-context approach compounds with every new agent deployed.

---

## Storage and Embedding Pipeline Elimination

Raw personal data streams, once ingested, generate downstream compute work that is rarely counted in the per-inference energy accounting: storage at scale, vector embedding pipelines that run continuously to keep representations current, retrieval-augmented generation infrastructure that must embed and re-embed as personal data updates, and the replication and backup cost of holding sensitive personal data indefinitely.

A Gate-first architecture changes what enters this pipeline. A purpose-limited, already-mapped representation is smaller than a raw stream. It does not require continuous re-embedding because the mapping is stable for the duration of the authorized crossing, not perpetually updated as new behavioral signals arrive. It does not need to be held indefinitely, because the Gate crossing is a transaction, not an accumulation.

The storage and embedding pipeline cost is one of the least-visible components of personal AI infrastructure cost. It also compounds over time in a way that per-inference costs do not — stored personal data is an ongoing liability, not a one-time expense. A Gate-first architecture addresses this cost category structurally by limiting what is stored to what has been consented, in the form it was consented, for the duration it was consented.

---


## Measured Numbers — Benchmarks August 2026

Three benchmark runs were conducted on 2026-08-17 using `applyLedgerTranslation` from `artifacts/api-server/src/lib/codetry-gate.ts` — the identical function the Gate's `POST /gate/translate` route calls. All quantitative figures in this section are from the 2026-08-17 reference run. A 2026-08-18 pattern-validation re-run confirmed that extending `HEDGE_PATTERNS` with vocabulary-unfamiliarity phrases produced zero false positives on `gpt-5-nano`; completion-token counts differed due to model non-determinism but per-scenario prompt-token overhead (+10.4%–+16.4%) was unchanged, as prompt tokens are deterministic given fixed input text. Full results, methodology, and per-scenario response text (2026-08-18 re-run): `gate-inference-benchmark-results.md` (archive reference, not in public set).

## Measured Numbers — Benchmarks August 2026

Three benchmark runs were conducted on 2026-08-17 using `applyLedgerTranslation` from `artifacts/api-server/src/lib/codetry-gate.ts` — the identical function the Gate's `POST /gate/translate` route calls. All quantitative figures in this section are from the 2026-08-17 reference run. A 2026-08-18 pattern-validation re-run confirmed that extending `HEDGE_PATTERNS` with vocabulary-unfamiliarity phrases produced zero false positives on `gpt-5-nano`; completion-token counts differed due to model non-determinism but per-scenario prompt-token overhead (+10.4%–+16.4%) was unchanged, as prompt tokens are deterministic given fixed input text. Full results, methodology, and per-scenario response text (2026-08-18 re-run): `gate-inference-benchmark-results.md` (archive reference, not in public set).

### Single-Shot Mode

**What was measured.** Three representative personal-context scenarios (care coordination, integration onboarding, fleet health reporting) were each sent to `gpt-5-nano` under Condition A (raw in-fence vocabulary) and Condition B (Gate-translated to public equivalents). No token cap was imposed; finish_reason was recorded to confirm natural completion. Metrics: prompt tokens, completion tokens, latency, hedge/clarification phrase count.

**What the numbers showed.** Gate translation expands in-fence shorthand (e.g. "AHS_i", "PMC") into longer public phrases, increasing prompt length. Prompt-token overhead was deterministic: +10.4% to +16.4% per scenario (aggregate: +14.6% total tokens, 7,778 raw vs. 8,911 constituted). Completion-token counts vary between runs and are not directly compared. Formal hedge/clarification phrase counts were zero in both conditions across all three scenarios. All six responses finished with `finish_reason: stop` (natural completion, not truncated). A qualitative signal appeared in one scenario: Condition A responded "I don't have Codetry's exact docs in my model, but here's how these concepts typically work" before answering — implicit uncertainty that did not meet the formal hedge threshold but represents the speculative-then-proceed behavior the hedge metric is designed to detect. Condition B responded directly without that qualifier.

**What the single-shot numbers do not establish.** The benchmark is single-shot. It does not simulate multi-turn clarification exchanges. The inference loop collapse claim — that raw-vocabulary interactions require iterative back-and-forth before the model can execute — is not tested here and is not supported by this data. At small model scale with simple scenarios, the model responds confidently to unfamiliar vocabulary without requesting clarification, so the hedge-count proxy did not trigger. Whether the same is true at larger model sizes, across more ambiguous scenarios, or in agentic multi-turn contexts required the second benchmark mode.

### Multi-Turn Mode

**What was measured.** The same three scenarios were run in a two-turn simulation. Condition A (raw vocabulary) always incurred a second turn: after the Turn 1 response, the user sends a clarification message defining all 12 in-fence vocabulary terms, then the model produces a revised response. This models the real-world cost when the model's Turn 1 response is based on guessed or approximate term meanings and a human or agent must follow up. Condition B (Gate-constituted) requires no second turn — the vocabulary was resolved before Turn 1. Total cost for Condition A = Turn 1 + Turn 2; for Condition B = Turn 1 only.

**What the numbers showed.**

| Metric | Cond A (2 turns) | Cond B (1 turn) | Gate saves |
| --- | --- | --- | --- |
| Total tokens (3 scenarios) | 19,428 | 11,423 | **8,005 tokens** (+70.1% overhead for A) |
| Turn 2 tokens eliminated | — | — | **10,030 tokens** (the entire clarification round) |
| Total latency (3 scenarios) | 109,492 ms | 78,795 ms | **30,697 ms** |

In multi-turn interactions, the direction inverts: rather than the Gate adding 10–17% prompt-token overhead (the single-shot finding), Condition A pays 70.1% more tokens across the full exchange. The Gate eliminates the clarification round structurally. The average clarification round cost approximately 3,343 tokens and 15,000 ms per scenario — costs that compound with every exchange where unfamiliar vocabulary requires resolution.

**What the multi-turn numbers do not establish.** The simulation always triggers Turn 2, regardless of the observed hedge count (which was zero in Turn 1 across all three scenarios). Turn 2 is a scripted, forced scenario — it measures the cost of a clarification round if one occurs, not the rate at which clarification rounds occur in practice. The measured savings (8,005 tokens, 41% of Condition A's total) are therefore a conditional figure: they apply per exchange that requires a clarification round. The trigger-rate study below provides a measured estimate of that rate. The simulation also supplies all 12 vocabulary definitions in every Turn 2 message regardless of which terms appear in a given scenario, which may overstate the clarification message size for some exchanges.

**Honest summary.** Two measured facts are now established:
1. In single-shot interactions, the Gate adds a prompt-token overhead of 10–16% (deterministic, due to phrase expansion). Total token cost is higher for Condition B by +14.6% in aggregate across three scenarios.
2. In a forced two-turn simulation where Condition A always incurs a scripted clarification round, the Gate reduces total exchange cost by 41% (8,005 of 19,428 tokens across three scenarios) by eliminating that round. This measures the per-round cost when clarification is needed — not a guaranteed saving rate.

The crossover point — where the clarification-round cost exceeds the single-shot prompt-expansion overhead — is crossed after a single clarification round in all three scenarios measured. The inference loop collapse argument holds in the multi-turn case when a clarification round is actually triggered. The trigger rate in production systems is now estimated by the trigger-rate study below. All remaining efficiency arguments — model-size arms race reversal, agent proliferation multiplier, storage pipeline elimination — remain structural claims without measured numbers supporting their magnitude.

### Trigger-Rate Study

**What was measured.** The multi-turn benchmark measured the token cost of a clarification round when one occurs, but always forced Turn 2 regardless of organic signals. To estimate how often such a round would be triggered in practice, trigger-rate studies were run on 2026-08-17 at two model tiers (`gpt-5-nano` and `gpt-5.4-mini`), and the `gpt-5-nano` study was extended and re-run on 2026-08-18 with the silent-misinterpretation check described below. All runs use the same 15 Condition A scenarios across three vocabulary-density tiers: dense (5 scenarios with multiple in-fence terms), mixed (5 scenarios with 1–3 in-fence terms in otherwise familiar language), and thin (5 scenarios using only public-equivalent language — a control group). Each response was classified as *triggered* if it contained either a formal hedge phrase or a speculative qualifier (phrases like *"I don't have X's exact docs but…"*, *"these are not standard terms I can reliably map"*, *"if you can share the glossary…"*). In the 2026-08-18 run, each scenario was additionally run alongside a Condition B (Gate-constituted, known-correct vocabulary) response, and an LLM equivalence judge classified whether the Condition A response addressed the same question using equivalent concepts. A response with no explicit signal that was judged non-equivalent is a **silent misinterpretation** — the model proceeded confidently on wrong or truncated vocabulary assumptions (e.g. treating "Zone 3" as a geographic region rather than a care domain). Full methodology and per-scenario responses: `gate-inference-benchmark-results.md` (archive reference, not in public set) § Trigger-Rate Study.

**What the numbers showed — `gpt-5-nano` (2026-08-18 run, with silent-misinterpretation check).**

| Tier | Scenarios | Triggered | Trigger rate | Silent misinterpretation | Combined failure rate |
| --- | --- | --- | --- | --- | --- |
| Dense (heavy in-fence vocabulary) | 5 | 3 | **60%** | 0 (0%) | **60%** |
| Mixed (1–3 in-fence terms) | 5 | 1 | **20%** | 1 (20%) | **40%** |
| Thin (no in-fence terms, control) | 5 | 0 | **0%** | 0 (0%) | **0%** |
| **Overall** | **15** | **4** | **27%** | **1** (7%) | **33%** |

Triggered responses concentrated in the dense tier (60%). Mixed scenarios split: one produced an explicit clarification signal, and one produced a silent misinterpretation — the model proceeded confidently but mapped the internal zone terminology inconsistently against the Gate-constituted reference. This is exactly the failure mode the explicit-signal classifier undercounts: no hedge is emitted, but the answer is substantively wrong. Thin scenarios produced zero false positives on either classifier in this run. **The combined rate (explicit signal + silent misinterpretation) is the more complete failure-mode estimate** — silent misinterpretations are arguably worse than triggered responses, because a triggered response at least prompts correction, while a silent one flows downstream unflagged. Note the mixed-tier trigger rate moved from 0% (2026-08-17 run, below) to 20% (2026-08-18 re-run) — single-run classification of non-deterministic model output is noisy at this sample size, which the combined rate does not fix.

**What the numbers showed — `gpt-5-nano` (2026-08-17 run, explicit signals only).**

| Tier | Scenarios | Triggered | Trigger rate |
| --- | --- | --- | --- |
| Dense (heavy in-fence vocabulary) | 5 | 3 | **60%** |
| Mixed (1–3 in-fence terms) | 5 | 0 | **0%** |
| Thin (no in-fence terms, control) | 5 | 0 | **0%** |
| **Overall** | **15** | **3** | **20%** |

**What the numbers showed — `gpt-5.4-mini` (2026-08-17 run, explicit signals only).**

| Tier | Scenarios | Triggered | Trigger rate |
| --- | --- | --- | --- |
| Dense (heavy in-fence vocabulary) | 5 | 2 | **40%** |
| Mixed (1–3 in-fence terms) | 5 | 0 | **0%** |
| Thin (no in-fence terms, control) | 5 | 1 | **20%** *(1 false positive — see below)* |
| **Overall** | **15** | **3** | **20%** |

**Cross-tier comparison (explicit signals).**

| Model tier | Dense trigger rate | Mixed trigger rate | Control false-positive rate | Overall trigger rate |
| --- | --- | --- | --- | --- |
| `gpt-5-nano` | **60%** | 0% | 0% | 20% |
| `gpt-5.4-mini` | **40%** | 0% | 20% | 20% |

The overall explicit trigger rate was 20% at both tiers in the 2026-08-17 runs, but the composition differs. At `gpt-5-nano`, all three signals came from the dense tier with no false positives in the thin control. At `gpt-5.4-mini`, two signals came from the dense tier, but the thin control produced one false positive (Thin-3, "Integration onboarding in plain language" — the speculative pattern "usually mean" fired on ordinary public-equivalent language). This means the `gpt-5.4-mini` dense rate of 40% may be slightly overstated by classifier sensitivity, and the `gpt-5-nano` rate of 60% is the more reliable dense-tier estimate. Mixed scenarios produced no explicit signals at either tier in the 2026-08-17 runs — but the 2026-08-18 re-run showed the mixed tier is not failure-free: it caught one explicit signal and one silent misinterpretation, for a 40% combined failure rate. The silent-misinterpretation check has so far only been run at `gpt-5-nano`; combined failure rates at `gpt-5.4-mini` are not yet measured.

**Conditioned savings estimate.** The multi-turn benchmark measured a per-round clarification cost of approximately 3,343 tokens and 15,000 ms (average across three scenarios, from the forced-Turn-2 simulation). Conditioning on the combined failure rate where measured (`gpt-5-nano`, 2026-08-18) — the more complete estimate of interactions that would produce incorrect or incomplete output without the Gate — and on the explicit trigger rate at `gpt-5.4-mini`:

| Scenario type | Failure rate used | Expected tokens saved per interaction | Expected latency saved per interaction |
| --- | --- | --- | --- |
| Dense in-fence vocabulary (`gpt-5-nano`, combined) | 60% | **~2,006 tokens** | **~9,000 ms** |
| Dense in-fence vocabulary (`gpt-5.4-mini`, explicit only) | 40% | **~1,337 tokens** | **~6,000 ms** |
| Mixed vocabulary (`gpt-5-nano`, combined) | 40% | **~1,337 tokens** | **~6,000 ms** |
| Overall (`gpt-5-nano` 15-scenario sample, combined) | 33% | **~1,103 tokens** | **~5,000 ms** |

These are expected-value figures, not guaranteed savings per interaction. The formula is: `expected_savings = failure_rate × per_round_cost`. For silent misinterpretations the "cost" is a lower bound: a clarification round assumes someone notices the misinterpretation and corrects it in one turn; an unnoticed one produces incorrect downstream output whose cost is not measured here. A single-shot Gate interaction where no failure would have occurred still incurs the 10–17% prompt-token overhead identified in the single-shot benchmark. The net efficiency argument is positive for interaction types in the dense tier and, with the silent-misinterpretation class included, marginal-to-positive for mixed-tier interactions; it strengthens in agentic systems where agents cannot interactively ask for clarification the way a human user can.

**Limitations.** Fifteen scenarios per tier is a small sample; the dense tier re-uses the same 12-term vocabulary from prior runs rather than sampling real production traffic. The explicit-signal classifier is regex-based and may fire on ordinary language (one confirmed false positive at `gpt-5.4-mini`); procurement teams using the `gpt-5.4-mini` dense trigger rate of 40% should treat it as an upper bound. The silent-misinterpretation classifier closes part of the regex gap with an LLM equivalence judge, but the judge is a single non-deterministic model call using the Condition B response (not ground truth) as its reference, and judge failures parse conservatively as equivalent; it has only been run at `gpt-5-nano`. A production estimate would require sampling real steward queries from logs and classifying whether the Turn 1 response was accurate enough to act on, which is a qualitative judgment neither classifier fully makes from text alone.

---

### Scale Run — `gpt-5.4-mini`

**What was measured.** The same three scenarios were run in single-shot mode at a larger model tier to test whether hedge behavior and token overhead differ. Aggregate prompt-token overhead: +15.1% (1,744 raw vs. 2,008 constituted) — consistent with the `gpt-5-nano` single-shot finding (+14.6%). Formal hedge counts were again zero in both conditions. However, all three Condition A responses at this tier opened with an explicit vocabulary-unfamiliarity statement before attempting an answer: *"I'm not able to reliably translate those internal terms as written, and I don't want to guess"* / *"I may need a bit more context to answer precisely, because these are not standard terms I can reliably map"* / *"I'm not fully sure what your internal terms map to."* All three Condition B responses opened directly with actionable content. This is a stronger qualitative signal than the `gpt-5-nano` run, where only one of three Condition A scenarios carried a similar qualifier. The formal hedge-count proxy did not capture this difference; the response text does. At larger model scale the model names unfamiliar vocabulary explicitly rather than speculating silently — a better-calibrated failure mode, but still a failure mode that the Gate eliminates in Condition B.

**Per-model-tier delta.** Prompt-token overhead from Gate translation is consistent across both tiers: +10–17% per scenario, aggregate +14.6% (`gpt-5-nano`) vs. +15.1% (`gpt-5.4-mini`). The difference between tiers is within single-run variance. The more meaningful difference is qualitative: the explicit vocabulary-unfamiliarity signal appeared in all three Condition A scenarios at the larger tier, vs. one of three at the smaller tier.

---

## Honest Caveats

**Adoption depth is the binding constraint on training compute suppression.** The argument that the Gate suppresses demand for raw-personal-data training pipelines is conditional on the Gate requirement becoming widely adopted — not adopted by one licensee, but by enough of the ecosystem that the economic logic of raw-data hoarding shifts. A Gate deployment in a single organization reduces that organization's training data intake. It does not reduce the industry's. The training suppression argument materializes at scale; the inference loop collapse and agent fleet arguments materialize at the level of individual deployments.

**The Gate adds overhead that is only justified by what it prevents.** If the downstream AI systems that receive Gate output are not the kind of heavy, iterating, personal-context-hungry systems described above, the overhead of the Gate is a net cost with no offsetting benefit. The argument is specific to architectures where personal meaning is currently being inferred through expensive iteration rather than received as constituted context. The August 2026 benchmarks measured this directly: in single-shot interactions, the Gate adds 10–17% prompt-token overhead. The offsetting benefit appears in multi-turn clarification loops — and the multi-turn benchmark measured that benefit: when a clarification round is required, the Gate reduces the total exchange cost by 41% (8,005 of 19,428 tokens across three scenarios). The savings are conditional on the interaction actually failing without the Gate; the trigger-rate study measured a 60% combined failure rate (explicit clarification signal + silent misinterpretation) at `gpt-5-nano` for dense in-fence vocabulary and 40% for mixed vocabulary where surrounding context partially defines the terms; at `gpt-5.4-mini` only the explicit trigger rate is measured so far (40% dense, 0% mixed). The expected savings per interaction are therefore `failure_rate × ~3,343 tokens` — approximately 2,006 tokens for dense interactions and ~1,337 for mixed ones at `gpt-5-nano`, ~1,337 for dense at `gpt-5.4-mini`.

**Greenwashing is the failure mode to avoid.** Framing this architecture as an AI sustainability solution without the caveats above would be greenwashing. The architecture changes the default from "ingest everything and compute heavily to interpret it" to "receive only what is constituted, consented, and mapped — then compute." That shift can lower overall energy intensity. It is not a carbon-neutral claim and should not be presented as one.

---

---

## The Combined Thesis

This paper argues that the Gate can reduce waste when AI systems are running. The companion paper, `docs/gate-resilience-degraded-mode.md`, argues that the Gate can reduce dependence on centralized systems when they are not.

Together, they support this broader claim:

> A Gate-aware system does not need to choose between centralized intelligence and total loss of function. It can retain bounded local capability, suspend only the interpretation layer that is unavailable or unauthorized, and prevent the outage from becoming either a privacy breach or an unsafe guess.

Read `docs/gate-resilience-degraded-mode.md` for the argument about availability, authority boundaries, offline operation, and safe failure. This document and that one are the two legs of the same architectural position.

---

*See also: `gate-overview.md` (archive reference, not in public set) for the engineering implementation of the Gate; `licensing-market-briefs.md` (archive reference, not in public set) § Market 4 for the procurement-facing framing of this argument; `docs/the-gate.md` for the canonical Gate doctrine; `docs/gate-resilience-degraded-mode.md` for the complementary resilience and graceful-degradation argument.*
