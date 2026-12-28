# C2C, Silent-Null, and Codetry: a Boundary Map

**Research date:** 2026-12-09  
**Status:** Source-backed mapping; not a C2C security evaluation.

## Bottom line

Cache-to-Cache (C2C) is a real inter-model communication method: it projects and fuses one model's key-value (KV) cache with another model's cache, using a learned gate to select receiver layers. It removes the explicit text message between the two models. The primary paper evaluates task performance and latency, not prompt-injection resistance, provenance, human audit, or activation-level safety. Its own failure analysis shows that an inaccurate source model can mislead the receiver. That is evidence for a transfer-quality risk, not evidence of a hidden-injection attack. ([C2C paper, arXiv v2](https://arxiv.org/abs/2510.03215); [official implementation](https://github.com/thu-nics/C2C))

The supplied post is therefore **right about the missing intermediate transcript, but stronger than the evidence on the security consequences**. “No text generated between models” does not mean “no audit is possible.” A system can record the source, versions, transformation, recipient, and transfer decision. Those records still cannot make a high-dimensional cache human-readable or prove what the receiver understood.

The December 8, 2026 Zenodo paper *Silent-Null Failure and the Textual Uncanny Valley* raises a related concern about failures that remain latent until a triggering condition. It does not directly test C2C or establish “Silent-Null Failure” as an independently validated C2C threat class. The connection between the two is a **research hypothesis**, not an empirical result. ([Zenodo record 24961076](https://doi.org/10.5281/zenodo.24961076))

## What the sources establish—and what they do not

| Claim | Evidence status | Boundary |
|---|---|---|
| C2C avoids an explicit intermediate text message. | **Established as the method described in the paper.** The source model's KV cache is projected and fused with the receiver's cache; a learned gate selects target layers. | “Raw thoughts” is misleading shorthand. The cache is model state, and C2C transforms/fuses it. It is not evidence of conscious thought or telepathy. |
| The C2C path is impossible to audit. | **Not established.** The paper does not evaluate an audit or provenance layer. | Text-based semantic inspection is absent at that boundary; operational logging and cryptographic provenance remain possible. They do not reveal the cache's full meaning. |
| A hidden prompt injection will execute immediately in the receiver. | **Unresolved threat hypothesis.** The C2C paper does not report a prompt-injection or adversarial cache-transfer evaluation. It does report cases where inaccurate sharer context leads the receiver to a wrong answer. | A wrong answer from inaccurate context is not the same as demonstrated malicious instruction transfer. A controlled security evaluation is needed. |
| A cache transfer is cryptographically unverifiable. | **Overstated.** A manifest can be signed and the exact payload and model/fuser artifacts can be hashed. | Cryptography can bind a key and a byte sequence to a receipt; it cannot prove semantic truth, safety, authorization, or the receiver's interpretation. |
| Morpho-Root must inspect latent topology before fusion. | **Proposed research direction, not an existing capability.** The current Morpho-Guard evidence describes generation-time checks over decoded prefixes, not inspection of C2C cache tensors. | Do not claim activation-level verification until its object, limits, false-positive rate, false-negative rate, and independent test method are defined. |
| C2C is Silent-Null Failure “at its extreme.” | **Analogy/hypothesis only.** The Silent-Null paper argues that some misalignment could remain unobservable until triggered; it does not evaluate C2C. | A non-text transfer channel and a latent, untriggered failure are different phenomena. Their relationship remains open. |

The C2C paper reports improved accuracy and latency on its chosen tasks and configurations. Those results support a performance claim in that scope; they are not a safety, privacy, auditability, or authority evaluation. The authors mention privacy-aware cache transmission as a future direction, not as a demonstrated privacy guarantee. The paper also documents a failure mode in which an inaccurate sharer misleads a stronger receiver, especially in some weak-sharer/strong-receiver pairings. ([C2C paper, Sections 4–5 and Appendix A.4.6](https://arxiv.org/abs/2510.03215))

The Silent-Null paper is a Zenodo item classified in its record as a thesis/dissertation. It starts from an author-reported keyboard-prediction example and develops a conceptual argument about latent, untriggered failures. Its Morpho-Guard figures are explicitly bounded to small, controlled samples, and the paper itself says those intervention counts are not false-refusal or attack-success rates; it also says general Logographic AI remains a theoretical paradigm rather than a completed system. These qualifications matter: the paper is a primary source for its own proposal, not independent validation of its broader claims. ([Zenodo record and paper](https://doi.org/10.5281/zenodo.24961076))

## Where this fits in Headwaters and Codetry

The existing Morpho-Root/Codetry map already assigns the systems distinct jobs: Morpho-Root is a proposed **intra-node generation constraint**; Codetry is the **inter-node authority and handoff contract**. A candidate that passes a structural rule is not thereby true or authorized, and Gate approval cannot certify a candidate's evidence. The existing map also states that the current Morpho-Guard run is a bounded decoded-prefix intervention, not native latent-state verification or a tested Morpho-Root/Codetry integration. ([Morpho-Root and Codetry research map](morpho-root-codetry-dual-track-map.md))

For C2C, Codetry can govern whether a transfer is allowed, for which purpose, to which recipient, and under what current authority. It cannot inspect or certify the latent semantics merely by governing the boundary. Meaning Sovereignty's protocol fields—origin, custody, purpose, scope, decision, provenance, reversibility, contestability, and exit—remain the right cross-node contract. A signature or compatibility result is evidence about a bounded protocol event, not semantic authority. ([Meaning Sovereignty Contract](../docs/meaning-sovereignty.md))

The Continuity Compiler is not a general AI-security scorecard. Its numbered levels apply to claims about continuity and personhood, not to C2C safety. Its useful transferable discipline is narrower: state what the record directly supports, preserve unresolved alternatives, and prohibit evidence from being promoted into a stronger claim. A C2C study should use an AI-security threat model and its own declared measures instead of borrowing the Continuity Compiler's levels. ([Continuity Compiler doctrine](../docs/consciousness-continuity-compiler.md))

This also keeps C2C out of the consciousness-theory inventory. It is a model-to-model representation-transfer method, not a theory of phenomenal experience, conscious access, or shared minds. “Telepathy” can remain a metaphor for the missing text interface, not a scientific description.

## A practical, bounded handoff pattern

If a future Codetry adapter ever accepts a C2C transfer, treat the cache as an opaque, derived carrier—not as the source record and not as a self-authenticating message.

| Layer | Record or check | What it establishes | What it does not establish |
|---|---|---|---|
| **Provenance** | Source/context references; sender and recipient; source- and receiver-model identifiers; model and fuser/checkpoint hashes; transformation/code version; timestamp; payload hash; signed transfer receipt. | Which declared artifacts and versions participated, and whether the recorded bytes match the receipt. | That the source is true, the fuser is safe, or the receiver understood the data as intended. |
| **Authority** | Requested purpose and scope; current authorizing decision; recipient; expiry/revocation; Gate result and reason. | Whether this particular transfer is permitted under the stated local rules. | Whether the transferred semantics are accurate or harmless. |
| **Human review** | A separate readable account of the source claims, citations, uncertainty, and intended task, clearly labeled as a lossy sidecar rather than a decoding of the cache. | What a reviewer can inspect and contest using ordinary evidence. | A faithful, complete translation of the cache's internal representation. |
| **Receiver behavior** | Model/fuser compatibility checks, refusal path, output logging, and downstream action checks. | What the receiving system did under the recorded test conditions. | A proof that every hidden representation or future behavior was inspected. |

The receiving Gate should hold or refuse when the declared source, versions, purpose, scope, or current authority are missing or mismatched. A valid signature can support custody and integrity checks, but it must never be displayed as a “safe cache” certificate. If an application cannot provide a reviewable source account or define a way to contest and exit the transfer, the honest result is that the semantic handoff remains opaque—not that the system has solved opacity by signing it.

## Research questions that would move this beyond analogy

1. **Threat model:** Which components may be untrusted—the source model, its prompt/context, the fuser, model weights, host, or recipient—and what outcome counts as a violation?
2. **Transfer effect:** Under matched tasks, does C2C cause the receiver to follow source instructions or claims that it would not follow from a properly scoped text handoff? What benign transfer errors occur?
3. **Audit boundary:** Which parts of the operation can be reconstructed from the signed sidecar, and which semantic claims remain unobservable to a human reviewer?
4. **Gate behavior:** Do missing provenance, changed fuser versions, expired permissions, scope mismatch, and explicit refusal reliably prevent transfer or downstream action?
5. **Morpho-Root scope:** Can a specified structural rule be enforced before or during a cache-fusion operation? If so, what exactly is checked, and how are false blocks and missed cases measured?
6. **Silent-Null definition:** What observable event would count as a Silent-Null failure in this setting, and what result would falsify the proposed connection?

The existing synthetic dual-track benchmark is useful for exercising separate evidence and authority decisions, but it does not execute a C2C model or inspect real KV caches. Any future result should say so plainly. A first real interoperability test would need a frozen, versioned connector, a documented threat model, matched control conditions, independently reviewed outcomes, and separate reporting for transfer integrity, authorization, receiver behavior, and human interpretability.

## Sources and connected doctrine

- Tianyu Fu et al., *Cache-to-Cache: Direct Semantic Communication Between Large Language Models*, arXiv:2510.03215v2, 2026-03-02; accepted at ICLR 2026. [Paper](https://arxiv.org/abs/2510.03215) · [official code](https://github.com/thu-nics/C2C).
- Saved source notes: C2C paper; its dedicated registry is [c2c-silent-null-sources.json](c2c-silent-null-sources.json).
- *Silent-Null Failure and the Textual Uncanny Valley: A Paradigm Reconstruction of the Superalignment Dilemma from the Perspective of Logographic AI*, Zenodo record 24961076, 2026-12-08. [DOI](https://doi.org/10.5281/zenodo.24961076).
- Saved source note: Silent-Null paper.
- Liu, Shen and Zeng Jialiang, *From External Probes to Structural Pruning: Verification of Generation-Stage Blocking via Morpho-Root Relational Constraints*. [Morpho-Guard repository](https://github.com/WindSeaAI/Morpho-Guard) · [Zenodo study record](https://doi.org/10.5281/zenodo.24168146).
- Liu, Shen, and Bobbie Parr, *Node-Level Pruning and Inter-Node Sovereignty*. [Zenodo record 24398528](https://doi.org/10.5281/zenodo.24398528).
- Internal doctrine: [Meaning Sovereignty](../docs/meaning-sovereignty.md), [Continuity Compiler](../docs/consciousness-continuity-compiler.md), and [Codetry Evidence Register](../docs/codetry-evidence-register.md).
- Supplied secondary summary: `attached_assets/Pasted-China-built-telepathy-for-AI-Researchers-proved-that-tw_1796815539497.txt`. Its “telepathy” framing and security interpretation are not treated as primary evidence.
