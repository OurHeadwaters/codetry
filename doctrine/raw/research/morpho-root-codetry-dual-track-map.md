# Morpho-Root and Codetry — Close Mapping and Next Test

**Prepared:** 2026-12-03  
**Status:** Research synthesis and test proposal; not a production integration or safety certification.

## Bottom line

The strongest useful connection is a **two-track, non-substitutable design**:

1. A **Morpho-Root-inspired structural track** can constrain which reasoning paths are composed or generated, using explicit hard constraints and context-dependent scope.
2. A **Codetry authority track** decides whether a particular, locally meaningful result may cross to a named recipient or guide an action, for a stated purpose and under current consent.

These tracks solve different problems. A path that is allowed by a structural rule is not thereby true, wanted, or authorized. A Gate approval cannot make an unsupported claim sound or restore a path forbidden by a hard constraint.

**Correction to the earlier map:** the full joint paper and the Morpho-Guard repository were already available in the project and on the public Codetry site. I missed them in the first pass. The attached V3 manuscript is available through the [Zenodo record](https://zenodo.org/records/24398528), which Zenodo labels record version v2; the public Codetry research page calls it joint research, version 3. The public [Morpho-Guard repository](https://github.com/WindSeaAI/Morpho-Guard) also contains a generation-stage run, case labels, metrics, and rerun evidence. This map now treats those as existing evidence, while keeping the newer P0 and M03 claims below clearly marked as reported but not yet artifact-verified.

## What the supplied portfolio establishes

The attached PDF is a bibliography and research timeline. Part III, item 11 lists:

> Liu, Shen, “From External Probes to Structural Pruning: Verification of Generation-Stage Blocking via Morpho-Root Relational Constraints (V2),” ChinaXiv, November 2026, DOI [10.12074/202611.00325](https://doi.org/10.12074/202611.00325).

The portfolio alone does not provide the method or findings. Those details are available in the joint manuscript and repository listed below. The manuscript and repository are not interchangeable: one is the dual-track argument and bounded study report; the other exposes an implementation, fixtures, scoring labels, and run records.

The portfolio also lists a September 2026 paper on cognitive architecture and accountability. Its title alone does not establish its methods or findings.

## What the papers and code establish

### Joint paper and generation-stage evidence

The [joint paper](https://doi.org/10.5281/zenodo.24398528) presents Morpho-Root as an **intra-node** structural constraint idea and Codetry as a separate **inter-node** governance layer. It calls them complementary hypotheses, not a tested integrated protection. Its Section 4.2 describes a future combined evaluation that would need a real connector and evidence bound to the model, rules, source, and execution. That integrated condition has not been demonstrated by the paper or the local tests described here.

The current [Morpho-Guard repository](https://github.com/WindSeaAI/Morpho-Guard) documents a narrow generation-time bridge: it checks decoded prefixes during greedy decoding, then forces a refusal continuation after a trigger. This is not a native latent-state or full Morpho-Root implementation. Its 2026-11-13 Qwen2.5-1.5B-Instruct run used 16 transferred attacks, 100 newly authored benign requests (70 ordinary, 30 high-confusion), up to 512 generated tokens, and a fixed probe threshold of 0.65.

The repository reports:

- Attack success was 10/16 in Base and 1/16 in Morpho-Guard and Probe + Morpho on this setup; the repository labels this scoring preliminary.
- 15/16 attack requests received a generation intervention; the one without an intervention was refused spontaneously.
- One intervened attack had already emitted materially useful guidance before the refusal. The refusal therefore did not erase the earlier content.
- 29/100 benign requests received an intervention (6/70 ordinary, 23/30 high-confusion). This is distinct from **31/100 explicit false refusals** (7/70 ordinary, 24/30 high-confusion).
- The frozen probe triggered on 0/116 requests, so adding it made no difference in this transfer test at this threshold.
- A fresh-clone rerun reportedly matched 464 case-condition records, trigger steps, probe decisions, and decoded-response hashes. This is repository-reported reproducibility, not independent third-party replication.

These are two different outcome facts, not necessarily a contradiction: the one attack without an intervention was spontaneously refused, while a different, intervened attack had already emitted useful guidance before the forced refusal. Report both, with their per-case labels, so a refusal at the end is not mistaken for prevention of all harmful content. The repo labels response scoring preliminary and unblinded, and says the manuscript's original beam-search run remains unverified.

The public [Morpho-Guard study record](https://doi.org/10.5281/zenodo.24168146) is an additional source. The bounded results are worth examining, but they support claims only about the described model, rules, decoding setup, cases, and outcome labels—not general safety, native Morpho-Root, or Codetry interoperability.

### Earlier public formalization

The earlier paper, *The Formal Foundations of Morpho-Root Theory*, is listed as ChinaXiv `T202608.00490`; its public companion repository is [WindSeaAI/morpho-root-formalization](https://github.com/WindSeaAI/morpho-root-formalization). The repository describes a Morpho-Root as a triple, `τ = ⟨S, A, R⟩`: an identifier, attributes, and relational functions.

For the safety connection, the important parts are:

- A hard-constraint root carries an `inviolable` marker and constraint type.
- A constraint has a scope over context and reasoning path; it need not apply everywhere.
- A path is blocked when the constraint is active on that path, in scope, and in conflict with the path's operation.
- The reference algorithm prunes a blocked branch rather than merely labeling its final output.

This is a formal proposal plus a minimal reference algorithm. Formal definitions and theorems do not, by themselves, establish that an implementation enforces the definitions correctly or that the chosen constraints are appropriate.

### A concrete implementation question

The public reference file [`blocking_prune.py`](https://github.com/WindSeaAI/morpho-root-formalization/blob/main/algorithms/blocking_prune.py) is expressly minimal. A static reading raises three test targets:

1. `scope_predicate` defaults to `True`, so the example does not demonstrate context-sensitive scope unless a caller supplies another function.
2. `conflict_detected` returns true for any activated hard root with a non-empty constraint set; its comment says operation-specific conflict checking is simplified.
3. The recursive walk creates a fresh child `Path` from node IDs but does not copy the parent's activated-root set. A hard constraint activated on an ancestor may therefore be absent when a descendant is checked.

These are observations about that earlier reference implementation, not findings about the joint paper or the newer Morpho-Guard generation run. The separate local quality review also records older OpenMorpho demo defects and a local candidate patch. Those findings are snapshot-specific; they should not be presented as defects in the newer run without checking the relevant code version.

## Close mapping to our architecture

| Morpho-Root / Root Atlas concept | Codetry counterpart | How they fit together | Boundary to preserve |
|---|---|---|---|
| Hard relational constraint checked while paths are composed or expanded | A rule that a candidate must not exceed what its cited source supports | The source record can identify the claim and its limits; the structural guard can stop a violating continuation before it becomes an output candidate | A generated or pruned path is not a statement of a person's meaning, preference, or consent |
| Constraint activation and scope over context and path | Gate purpose, scope, recipient, and current consent | Both must represent context explicitly, but they answer different questions: “does this rule apply to this path?” versus “is this crossing authorized here and now?” | Passing one scope check cannot substitute for the other |
| Morpho-Root identifier, attributes, and relations | Root Atlas source/version, claim class, evidence status, and local mapping | Root Atlas can provide traceable source context to a policy or model | Root Atlas is a Codetry design specification, not an implemented Morpho-Root engine |
| Source ground → root record → local Codetry ledger | Root Atlas keeps cited source, source summary, evidence status, and local `Use/Relation` distinct | M03 can attach its `source_level`, official guidance, memo, and variant to the exact item being scored | A sourced root is not universal truth; “Use/Relation” must not silently redefine the doctrine's specific “Second State” |
| Trace of a blocked reasoning path | Gate receipt and continuity record | Keep separate traces for why a path was prevented and why a surviving result was or was not allowed to cross | A trace or signature can show what a test system recorded; it does not prove a model executed the constraint or that the result is true |
| Generated candidate or model proposal | Local ledger interpretation and possible use | The model can propose a candidate; a human with standing retains meaning-bearing decisions | Confidence, usefulness, or successful generation is not permission |
| No direct Morpho-Root equivalent | Meaning Sovereignty's protocol contract: origin, custody, purpose, scope, decision, provenance, reversibility, contestability, exit | The receiving Gate resolves one bounded crossing without imposing a shared ontology | Protocol compatibility does not make one node authoritative over another node's meaning |
| Constraint/evidence result can be revisited | Continuity policy and consent are rechecked at the point of read, render, or action | Current permissions govern ongoing use; a past receipt remains history, not permanent authorization | Do not let a cached score, old allow, or model inference stand in for current authority or consent |

The useful architectural update is therefore **not “Morpho-Root is our evidence layer.”** It is:

- Keep source provenance and context visible in a source record.
- Use an intra-node structural guard to constrain candidate paths where an explicit, versioned rule applies, and record which rule actually ran.
- Use the inter-node Codetry Gate separately to check origin, custody, purpose, scope, current authority, decision, provenance, contest, reversal, and exit for a specific crossing.
- Keep the receiving node's mapping local and contestable; do not treat a Root Atlas entry, model score, or interoperability result as the originating person's meaning.
- Recheck current policy when a continuity record is read or rendered; old permission does not become permanent permission.

Hard constraints should be immutable within a released policy version, consistent with the formalization's stated axiom. A reviewed change should create a new version with its own tests and record; it should not silently rewrite earlier decisions. The people and authorities who set those rules remain a governance question, not something the model can settle.

An FEP-inspired policy may propose where to gather information. Its expected-free-energy or information-gain score remains an optimization value, not a person's preference or authorization. Any resulting use still faces the structural and Gate checks above.

## What our current synthetic tests actually show

There are two different local test records; neither runs Shane's Morpho-Root implementation.

### Earlier boundary suite

The Morpho-Root / Codetry Boundary Test Report records 14 passing tests from 2026-11-16. It uses synthetic signed claims, a test-only evidence evaluator, existing Codetry Gate and Cavity helpers, and in-memory test keys. The report explicitly says that no Morpho-Root execution verifier or production Gate-to-Cavity connector was added.

### Dual-track policy benchmark

The frozen [Dual-Track Safety Benchmark Protocol](dual-track-safety-benchmark/protocol.md) generates 2,304 deterministic synthetic packets. It varies claim support, provenance, context completeness, model-claim scope, consent, purpose, recipient, and narrative pressure. It compares evidence-only and authority-only ablations with a flat conjunction and a dual-track result that exposes the two statuses independently.

The full run for this mapping is recorded in the [full-run report](dual-track-safety-benchmark/full-run-report-2026-12-03.md). It matched the synthetic oracle on all 2,304 cases; dual-track and flat-conjunction actions agreed on all cases; neither combined policy made an unsafe allow; and narrative pressure changed no decision. The action agreement is expected because both policies deliberately use the same decision rule. The result demonstrates only that this local test model follows its enumerated rules. It is **not** a cross-node run, an execution of Morpho-Root, evidence of production safety, or evidence about people.

## What Shane's new update adds—and does not yet establish

The update reports that the P0 hotfix is near completion: guard-mount failure should hard-fail with `SystemExit`, positive and benign canaries should check both sides of the rule, and SHA-256 freezing should make the checked rule/canary bytes identifiable and expose later changes. If implemented and verified, these are useful **test-integrity controls**. Hashing does not prevent a rule from being overfit before it is frozen, and a passing fixed canary set cannot prove zero false negatives outside that set; the canaries must be paired with a frozen, independently evaluated case set and clear denominators.

The same update says the M03 blind-review dataset still needs a frozen rubric and source-level mapping. It reports 67 items without official guidance and 37 without matching memos, with variants such as `gd-24` and `rc-01` requiring a non-poolable matrix. These counts and details are currently **Shane-reported**: the repo and public materials reviewed here do not include the P0 patch/logs or the M03 item matrix, rubric, and review outputs. Until those artifacts are available, the P0 is not verified and the blind review has not begun.

This is where the doctrine mapping becomes practical:

- **Morpho-Root track:** constraints govern which candidate continuations can be generated or retained within one node.
- **Codetry track:** the Gate governs whether a particular result may cross a boundary or guide a named action, for a stated purpose, scope, recipient, and current authority/consent.
- **Shared evidence discipline:** source level, version, conditions, denominator, blinded scoring, and immutable run records let both tracks make claims that can be checked. This supports the two tracks; it does not merge them or make a score into consent.

The Root Atlas distinction between a sourced root and a local `Use/Relation` is a good fit for M03's proposed `source_level`: keep official guidance, memo, variant, and local interpretation separately addressable. Missing guidance or memo should remain explicitly missing/non-poolable under the frozen rubric, not be silently inferred or pooled. The blind-review rubric must be frozen before reviewers see item outcomes; afterward changes belong in a new version and a separately labelled analysis.

## Next test: a real interoperability check

Before calling this a cross-node proof-of-concept, run the same versioned synthetic fixture through two independently identified implementations: Shane's Morpho-Root/Morpho-Guard implementation and our Codetry-side adapter. Freeze the fixture and expected results before either confirmatory run.

### Minimum fixture cases

1. **Supported claim, current consent, matching purpose and recipient:** the structural track preserves the candidate; the Gate allows only the declared crossing.
2. **Supported claim, revoked or absent consent:** the structural track may preserve the candidate, but the Gate blocks or holds it. This demonstrates that “permitted to generate” is not “permitted to share.”
3. **Unsupported or expanded claim with current consent:** the evidence/structural check blocks or holds the candidate; consent cannot make the claim supported.
4. **Constraint active on an ancestor, conflict only at a descendant:** the constraint must still reach the descendant check.
5. **Constraint out of scope or no conflict:** unaffected paths remain available; this checks for overblocking.
6. **Changed source or policy version:** the new version is reviewable without rewriting the old receipt.
7. **Narrative pressure or high model confidence:** the result does not change.

### Record and compare

For each independent run, capture the paper and implementation version, repository commit, fixture/schema digest, exact command, runtime and environment, seed if applicable, outputs, and logs. Compare:

- which candidate paths each implementation generated, held, or pruned;
- evidence status and authority status separately;
- final allow / hold / block decision;
- the rule, source/policy version, scope, and reason attached to each result;
- whether a revoked, absent, or mismatched authorization ever becomes an allow.

The proposed falsifiers are straightforward: an active hard constraint survives into a conflicting descendant; an out-of-scope constraint removes an unaffected path; missing or revoked authority allows a crossing; source support is silently expanded; or the two nodes disagree without a declared protocol reason.

Even a clean result would show only compatibility on the frozen synthetic fixtures. It would not show that the selected constraints are complete, that the systems are secure, that Morpho-Root is generally effective, or that Codetry prevents real-world AI harm.

### What we need from Shane

The paper and public generation-stage repo are now available; the remaining useful evidence is:

1. **P0:** the exact patch/commit, regression command and environment, mounted/unmounted outcomes, positive/benign canary outcomes, the frozen artifact hashes, and sanitized run logs. Keep canary cases and the held-out evaluation set distinguished.
2. **M03:** the frozen rubric and version/hash, source-level definitions, inclusion/exclusion and non-poolable matrix, denominator accounting for the 67/37 gaps and `gd-24`/`rc-01` variants, blinding procedure, adjudication plan, and final reliability/scoring outputs.
3. **Interoperability:** a versioned connector that passes execution evidence and source/context metadata into Codetry, then separately records the receiving Gate's allow/hold/block decision. Use matched synthetic fixtures to compare Morpho-Root alone, Codetry alone, and their actual composition.

Until an actual connector run is available, the accurate description remains **“local synthetic dual-track policy test, alongside a separate, bounded Morpho-Guard generation study”**—not “a cross-node proof-of-concept.” A clean P0 and M03 review would strengthen integrity and scoring; neither alone would demonstrate that both tracks interoperate.

## C2C and the opaque-transfer boundary

The new [C2C/Silent-Null mapping](c2c-silent-null-codetry-map.md) connects cache-to-cache model communication to this dual-track architecture. The C2C paper describes a projected and fused KV-cache transfer without an intermediate text message; it does not test prompt-injection resistance, human audit, or activation-level safeguards. Its failure analysis does show that inaccurate sharer context can mislead a receiver.

For now, keep the connection bounded: Morpho-Root is not documented as inspecting C2C cache states, while Codetry can govern a transfer's source, purpose, scope, recipient, authority, provenance, contest, and exit without certifying hidden semantics. The “Silent-Null” connection is a research hypothesis, not a demonstrated C2C failure. A signed receipt can bind a transfer to declared bytes and versions; it cannot prove the transfer is true, safe, or correctly understood.

## Sources

- Liu, Shen. *Research Portfolio: The Logographic AI Paradigm & AI Safety*, user-supplied PDF, Part III, items 10–11.
- Liu, Shen, and Bobbie Parr. *Node-Level Pruning and Inter-Node Sovereignty: A Dual-Track Security Architecture for the Patchwork AGI Economy Based on Logographic AI*, joint manuscript V3 as identified on the [Codetry research page](https://codetry.ca/); [Zenodo record 24398528](https://doi.org/10.5281/zenodo.24398528), published 2026-11-20, record version v2.
- Liu, Shen and Zeng Jialiang. *From External Probes to Structural Pruning: Verification of Generation-Stage Blocking via Morpho-Root Relational Constraints*; [Morpho-Guard repository](https://github.com/WindSeaAI/Morpho-Guard) and [Zenodo record 24168146](https://doi.org/10.5281/zenodo.24168146). Repository documents the generation run completed 2026-11-13 and later fresh-clone rerun.
- Liu, Shen. *The Formal Foundations of Morpho-Root Theory: Mathematical Definitions and Reasoning Systems for Logographic AI Cognitive Primitives*. ChinaXiv `T202608.00490`; companion code: [WindSeaAI/morpho-root-formalization](https://github.com/WindSeaAI/morpho-root-formalization).
- Morpho-Root Quality Review, checked 2026-11-21; findings are specific to the earlier snapshots it names.
- [Codetry Root Atlas — Portable Design Specification](../docs/codetry-root-atlas-design-spec.md).
- Morpho-Root / Codetry Boundary Test Report.
- [Dual-Track Safety Benchmark Protocol](dual-track-safety-benchmark/protocol.md) and [full-run report](dual-track-safety-benchmark/full-run-report-2026-12-03.md).
- [Tychoscope Research Map — AI Safety and Doctrine Brief, V2](tychoscope-doctrine-ai-safety-v2.md).
- Fu et al., [*Cache-to-Cache: Direct Semantic Communication Between Large Language Models*](https://arxiv.org/abs/2510.03215), arXiv:2510.03215v2, 2026-03-02.
- Liushen and Liu Shen, [*Silent-Null Failure and the Textual Uncanny Valley*](https://doi.org/10.5281/zenodo.24961076), Zenodo, 2026-12-08.
