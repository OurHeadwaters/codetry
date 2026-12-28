# Aquifer Energy Source — Evidence and Claim Ledger

*Supporting record. September 4, 2026.*

This ledger separates measured findings, external reference facts, structural hypotheses, and refused overclaims supporting `docs/aquifer-energy-source.md`.

## Claim classes

| Class | Meaning |
|---|---|
| Measured | Produced by a documented benchmark or operational observation |
| Referenced | Supported by an external scientific, regulatory, or statistical source |
| Structural hypothesis | Plausible architecture claim requiring production validation |
| Analogy | Useful correspondence that does not establish literal identity |
| Refused | Claim the evidence does not support |

## Repository measurements

### Aquifer three-condition pilot — instrumented, evidence pending

`scripts/src/aquifer-compute-pilot.ts` now records the minimum pilot measures
for unrestricted full-packet use, Gate-constituted use with the same model, and
stratified deterministic retrieval with a smaller model tier. Each run writes a
fingerprinted JSON record and a derived summary.

No compute-saving or source-quality claim is promoted from instrumentation
alone. Promotion requires at least three repetitions, complete independent
human review, valid outcomes in every Gate and stratified observation, and mean
source coverage no worse than the unrestricted condition. The current result,
if present in `aquifer-compute-pilot-results.md` (archive reference, not in public set), remains exploratory unless
that file explicitly says it is eligible for ledger review.

### Gate translation overhead — measured

`docs/gate-compute-efficiency.md` and `gate-inference-benchmark-results.md` (archive reference, not in public set) record that Gate translation expanded single-shot prompt tokens by approximately 10.4–16.4%, with an aggregate increase of 14.6% in the reference run.

**Interpretation:** the Gate has a real cost and may be a net cost for lightweight interactions that already succeed in one pass.

### Clarification-round avoidance — measured, conditional

In a forced two-turn simulation:

- raw condition: 19,428 tokens;
- constituted condition: 11,423 tokens;
- conditional saving: 8,005 tokens, or 41%;
- recorded latency difference: 30,697 ms.

**Limitation:** the clarification round was scripted. The result measures the cost avoided when clarification occurs, not a universal saving rate.

### Trigger and silent-misinterpretation study — measured, small sample

The 15-scenario `gpt-5-nano` run recorded a combined explicit-trigger or silent-misinterpretation rate of:

- 60% for dense internal vocabulary;
- 40% for mixed vocabulary;
- 0% for public-language controls;
- 33% overall.

**Limitations:** synthetic scenarios, small sample, non-deterministic output, regex classification, and one LLM equivalence judge. Production traffic is still required.

## External energy references

## External procedural-reuse reference

### SkillGLoW — referenced preprint

The September 2026 arXiv preprint *SkillGLoW: Procedural-Family Skill Consolidation for Self-Improving Agents on Long-Horizon Task Streams* proposes Global–Local Weave: local skills written from executions are grouped into procedural families, compressed into de-instantiated global priors, and supplemented by task-local regeneration rather than storing instance detail. A commit gate admits a revised prior only when execution shows that it does not degrade the deployed library.

Across four benchmark domains—mathematical reasoning, terminal automation, software repair, and embodied control—and three models, the authors report a 17.2-point average hard-score gain over a no-skill baseline, positive gains in all 12 continual-improvement runs, 18.0 points with local regeneration, and a library 3.6× more compact than a per-task pool. They also report transfer to unseen ALFWorld tasks from 73.9% to 83.9% without modifying the library.

Source: Zhang, Yan, Du, and Zhou, arXiv:2609.02217v1 (preprint, 2 September 2026): <https://arxiv.org/abs/2609.02217>

**Use boundary:** these are the preprint authors' reported agent-benchmark results, not peer-reviewed validation, Headwaters measurements, or evidence of current Headwaters compute or energy savings. SkillGLoW's performance gate is an external computational precedent only. Aquifer admission additionally requires provenance, purpose, consent, revocation, uncertainty, contestability, version, privacy, and approval by a human with standing.

### Global data-centre demand — referenced

The International Energy Agency's *Energy and AI* analysis projects global data-centre electricity consumption rising to approximately 945 TWh by 2030, with AI as the most important driver of growth alongside other digital services.

Source: <https://www.iea.org/reports/energy-and-ai/executive-summary>

### Inference energy per query — referenced

A 2026 Microsoft Research/Joule study estimates optimized frontier-scale inference at a median 0.31 Wh per ordinary query, with long-reasoning and agentic queries increasing consumption by more than an order of magnitude. The study emphasizes that estimates vary with workload, hardware, serving efficiency, utilization, output length, and accounting boundary.

Source: <https://www.microsoft.com/en-us/research/publication/energy-use-of-ai-inference-efficiency-pathways-and-test-time-scaling/>

**Use boundary:** these figures are planning inputs, not a Headwaters measurement.

### Canadian AI adoption — referenced

Statistics Canada reported that 19.2% of Canadian businesses used AI to produce goods or deliver services in the second quarter of 2026, up from 6.1% in 2024. Adoption was higher in information and cultural industries, finance and insurance, and professional, scientific, and technical services.

Source: <https://www150.statcan.gc.ca/n1/pub/11-621-m/11-621-m2026010-eng.htm>

## Hydrogeology and regulatory grounding

The doctrine uses standard hydrogeological distinctions among unconfined and confined aquifers, lower-permeability layers, recharge, drawdown, interference, and observation wells.

Useful public references:

- The Groundwater Project: <https://books.gw-project.org/>
- British Columbia, *Groundwater, aquifers and wells*: <https://www2.gov.bc.ca/gov/content/environment/air-land-water/water/groundwater-wells-aquifers>
- British Columbia, *Water policies*: <https://www2.gov.bc.ca/gov/content/environment/air-land-water/water/water-licensing-rights/water-policies>
- Manitoba, *Guide to Groundwater Withdrawal Approvals*: <https://gov.mb.ca/sd/pubs/water/water_rights/groundwater_withdrawal_approvals.pdf>

The Manitoba guide describes hydrogeological studies, water-bearing units, withdrawal quantities, supplementary wells, and potential effects. British Columbia maintains groundwater licensing, aquifer description, points of diversion, and an observation-well network.

**Legal boundary:** these are provincial examples. They do not establish one Canadian rule that separately licenses every geological layer.

## Structural hypotheses requiring a pilot

The following are plausible but not yet established:

1. A person-authored Format Signature reduces failed first responses.
2. Exact vocabulary mappings allow smaller models to match larger-model performance for bounded tasks.
3. Well Registry deduplication materially reduces agent-fleet inference.
4. Valid receipt replay reduces repeated generation without increasing stale-context errors.
5. Progressive computation lowers electricity per valid outcome.
6. Source-preserving Stomping Paths reduce human search and correction time.
7. Purpose-bounded data reduces embedding and re-embedding demand.
8. Broad adoption changes incentives for raw-personal-data training.
9. Procedural-family reuse reduces compute only after mature validated paths exist and new work produces actual authorized reuse hits.

## Minimum pilot measures

Every comparison must record:

- source-set fingerprint and version;
- purpose and licence;
- reuse hit or miss;
- retrieval method and depth;
- model provider and tier;
- input and output tokens;
- retries and clarification turns;
- latency;
- estimated and, where possible, metered electricity;
- unresolved claims before and after;
- human review minutes;
- corrections and reversals;
- valid completed outcome;
- assayable contribution returned to the path.

Compare:

1. unrestricted LLM workflow;
2. Gate-constituted context using the same model;
3. stratified routing with deterministic tools, retrieval, and model escalation.

## Refused evidence claims

- Token reduction equals proportional electricity reduction.
- Lower latency always means lower energy.
- One organization's deployment reduces global foundation-model training.
- Canadian adoption automatically produces national grid savings.
- A hydrogeological analogy validates information or social physics.
- More generated material means more knowledge.
- Family demographic change demonstrates thermodynamic demixing.
