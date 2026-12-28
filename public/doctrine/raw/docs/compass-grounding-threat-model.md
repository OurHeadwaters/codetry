# Compass Guide — Grounding Threat Model

*Locked August 2026. Living document — update mitigations and residual-risk notes when sibling tasks land or new corpus changes are made.*

---

## Purpose

This document is the horizontal audit layer for Compass Guide grounding health. It names every identified path by which the Compass Guide can produce a hallucinated or misleadingly-grounded answer, assigns severity, documents the current mitigation, and names residual risk and the specific task that closes or reduces it. It also defines the `<!-- RESEARCH_ONLY -->` corpus annotation protocol.

The objective is that grounding health becomes *visible and maintainable*, not just patched. The `grounding-health` admin endpoint (see below) operationalises the metrics described here.

---

## Six Identified Hallucination Vectors

### Vector 1 — Pre-model False Negative (Relevant Passage Not Retrieved)

**What it is:** A corpus entry that would correctly ground the answer is not returned by the retrieval step (lexical or semantic-fused), so the model lacks the material it needs. The model either refuses (best case) or draws on tangentially related passages and extrapolates (worst case).

**Severity:** High. The user receives either a refusal they didn't need or an answer grounded in weaker, adjacent material.

**Current mitigation:**
- Fused retrieval (lexical + semantic cosine similarity via `text-embedding-3-small`) blends term-frequency score with embedding similarity, reducing pure vocabulary mismatch failures.
- `COMPASS_RETRIEVAL_ALPHA` env var allows tuning the blend without a deploy.
- `AGENT_MIN_SCORE` / `AGENT_MIN_SOURCES` gates on agent/system calls prevent low-coverage retrievals from reaching the model in automated contexts.

**Residual risk:** Lexical retrieval still fails when a user's phrasing shares no terms with the correct passage (synonym blindness, dialect variation). Semantic retrieval fails when the embedding model hasn't seen the Headwaters vocabulary. The top-6 cutoff means a well-scoring off-topic result can displace a lower-scoring on-topic one.

**Closes / reduces with:** Sibling task — semantic retrieval tuning; `COMPASS_RETRIEVAL_ALPHA` env var. Tracked via `retrievalMethod` distribution in the grounding-health endpoint.

---

### Vector 2 — Pre-model False Positive (Irrelevant Passage Retrieved)

**What it is:** A corpus entry that is lexically or semantically close to the question but *doctrinally irrelevant* is included in the top-6. The model uses it as apparent grounding.

**Severity:** Medium–High. The answer looks grounded (it has citation markers) but is built on the wrong doctrine passage.

**Current mitigation:**
- The citation-verification step (`verifyCitations`) confirms that every `[source:slug]` marker names a slug from the *retrieved* set. It strips hallucinated slugs but cannot detect valid-slug-wrong-content use.
- The system prompt requires the model to name the specific doctrine document it is drawing from, creating a light audit trail.

**Residual risk:** A retrieved-but-irrelevant passage that contains plausible-sounding vocabulary can anchor an answer incorrectly while all citation markers pass verification. No automated detection exists for this today.

**Closes / reduces with:** Manual corpus gap analysis using the top-10-refusal-questions report in the grounding-health endpoint. Future: human review of low-citationCoverage traces.

---

### Vector 3 — Prompt-Soft Constraint (Model Ignores Grounding Rules)

**What it is:** The system prompt contains absolute rules (answer only from corpus passages, no invented doctrine). Under adversarial prompting, role confusion, or model updates, the model may ignore these rules and draw on training-time knowledge.

**Severity:** High. The answer appears to come from the corpus but is actually from the model's parametric memory.

**Current mitigation:**
- Rules 1–4 in the system prompt are framed as absolute constraints with specific mechanical instructions ("cite by name", "only slugs from passages supplied above").
- The citation-verification step catches cases where the model cites a slug that wasn't supplied.
- Agent/system calls require authentication (401 on anonymous agent calls) to prevent unauthenticated automated exploitation.

**Residual risk:** Soft prompt constraints are not cryptographically enforced. A model update or an adversarially crafted question can bypass them. The `citationWarning = "answer contained no citation markers"` signal in traces is the only current telemetry for this pattern.

**Closes / reduces with:** Sibling task — citation enforcement hardening. Track via `citationCoverage` average and `citationWarning` distribution in the grounding-health endpoint.

---

### Vector 4 — Post-generation Unchecked Citation (Hallucinated Slug)

**What it is:** The model generates a `[source:slug]` marker for a slug that was not in the retrieved set — it fabricated a source reference.

**Severity:** Medium. The citation verification step already strips these, so the user does not see them. But the stripped answer may have reduced support, and the strip is silent without a warning.

**Current mitigation:**
- `verifyCitations()` parses all `[source:slug]` markers and cross-checks against the retrieved slug set.
- `stripInvalidCitationMarkers()` removes hallucinated markers from the answer text.
- `citationWarning = "answer referenced sources not in retrieved set — stripped"` is written to the trace for audit.
- The response includes a top-level `citationWarning` field so the client can surface it.

**Residual risk:** Stripping changes answer text post-generation. The stripped answer may carry ungrounded claims without any marker. The `citationCoverage` metric captures this (low coverage after stripping = more ungrounded sentences) but does not block the answer.

**Closes / reduces with:** Sibling task — citation enforcement hardening (stricter pass/fail threshold). Tracked via `citationCoverage` average in the grounding-health endpoint; target ≥ 0.8 on non-refused traces.

---

### Vector 5 — Cross-passage Blending

**What it is:** The model retrieves two or more passages and combines facts from them in a way that is not stated in any individual passage. The result sounds grounded (it has citation markers pointing to real retrieved slugs) but the specific claim exists in neither source alone.

**Severity:** Medium. This is the hardest vector to detect automatically because all citations verify as valid.

**Current mitigation:**
- The system prompt requires grounding every claim in a specific named document and instructs the model not to add facts the passages do not contain.
- Sentence-level `citationCoverage` gives a proxy: if sentences lack markers, the model was synthesising without citation discipline.

**Residual risk:** No automated detection exists. Human review of flagged traces (unhelpful/wrong feedback) is the current mitigation. Cross-passage blending tends to surface in `feedback = "wrong"` traces.

**Closes / reduces with:** Manual review using the `feedback = "wrong"` signal in the grounding-health endpoint. Future: automated entailment checking.

---

### Vector 6 — Formal-corpus Open-question Speculation

**What it is:** The formal corpus (`shared/foundations/formal/*.md`) includes documents that describe open research questions — conjectures, unsettled empirical parameters, Millennium Prize Problems. If a passage from such a document is retrieved and the model draws on it without qualification, it may present speculation or open questions as settled doctrine.

**Severity:** Medium. The Headwaters system maps formal mathematical concepts onto doctrine. An unsettled formal question (e.g. the Hodge Conjecture) mapped onto doctrine should not be presented as resolved.

**Current mitigation:**
- The system prompt distinguishes corpus tiers: `[FORMAL]`, `[DOCTRINE]`, `[FOUNDATION]`, and instructs the model to frame formal passages differently ("The formal structure here…").
- The `<!-- RESEARCH_ONLY -->` annotation protocol (see below) allows specific sections within formal and foundation docs to be flagged at the corpus level so the model receives an explicit caution prefix.

**Residual risk:** Not all open-question passages carry a `<!-- RESEARCH_ONLY -->` annotation yet. The annotation protocol is new. Annotation coverage grows as formal docs are reviewed.

**Closes / reduces with:** This task (RESEARCH_ONLY corpus annotation). Tracked by: presence of `hasResearchOnlyBlocks = true` entries appearing in `retrievalMethod` traces. Manual audit: review `retrievedSources` in refusal traces that involve formal-tier entries.

---

## RESEARCH_ONLY Corpus Annotation Protocol

### Purpose

Certain sections of formal and foundation docs describe open research questions, unresolved conjectures, or explicitly unsettled empirical values. These sections should be retrieved normally (they are part of the corpus and can contextualise an answer) but the model must be instructed not to speculate beyond what is stated in them.

### Annotation syntax

In any formal (`shared/foundations/formal/*.md`) or foundation (`shared/foundations/*.md`) document, wrap a section that contains open research questions with the HTML comment block:

```markdown
<!-- RESEARCH_ONLY -->
... the open-question section content ...
<!-- /RESEARCH_ONLY -->
```

The corpus builder detects the presence of *any* `<!-- RESEARCH_ONLY -->` comment in a document during indexing and sets `hasResearchOnlyBlocks: true` on the `CorpusEntry`. It does not parse the sections structurally — detection is document-level (the flag signals that at least one open-question section exists).

### Retrieval-time behaviour

When the retrieval pipeline includes a `CorpusEntry` with `hasResearchOnlyBlocks: true` in the top-6, the full-text block sent to the model is prefixed with:

```
[NOTE: this document contains open research questions — do not speculate beyond what is stated]
```

This prefix appears in the corpus passage header, before the document content, so the model sees it as part of the grounding context rather than the system prompt.

### When to annotate

Annotate a section when it:
- Describes an open conjecture or unsolved problem (e.g. a Millennium Prize Problem)
- States explicitly that an empirical value is not yet measured or is uncertain
- Carries language equivalent to "Research Only", "Do Not Invent", or "open question"
- Contains a list of parameters whose values are explicitly described as unknown or pending

Do *not* annotate well-settled formal results that happen to have edge-case complexity, historical uncertainty, or ongoing extension research. The annotation is for content where the model *must not speculate* because the doctrine mapping depends on settled values.

---

## Known Gaps / Non-automated Items

The following mitigations are documented as gaps rather than shipped items:

| Gap | Reason not automated | Tracking mechanism |
|---|---|---|
| Automated alerting on grounding metric degradation | No production cron available; scheduled deployment doesn't expose in-process hooks | Manual: check grounding-health endpoint monthly |
| Per-user grounding analytics | Out of scope; privacy-sensitive | Not planned |
| Automated entailment checking for Vector 5 | Requires a second model call; latency and cost prohibitive today | Track via `feedback = "wrong"` in grounding-health endpoint |
| RESEARCH_ONLY annotation coverage audit | Requires manual doc review pass | Assign as a follow-up task after initial annotation round |

---

## Grounding Health Invariants

These are the expected steady-state values tracked by `GET /api/compass-guide/grounding-health`. Deviations indicate a grounding regression:

| Metric | Expected steady-state |
|---|---|
| `citationCoverageAvg` (non-refused traces) | ≥ 0.80 |
| `agentRefusalRate` | Higher than `refusalRate` (agents face stricter corpus-coverage gate) |
| `retrievalMethod.lexical-fallback` share | < 5% (embedding failures should be rare) |
| `feedback.wrong` share | < 10% of traces with feedback |
| `feedback.helpful` share | > 60% of traces with feedback |

If `citationCoverageAvg` drops below 0.65 or `feedback.wrong` rises above 20%, treat it as a grounding regression requiring investigation.

---

*Cross-references: `aquifer-agent-brief-aug2026.md` (archive reference, not in public set) §Grounding Health · `artifacts/api-server/src/routes/compass-guide.ts` · `shared/foundations/formal/` · `shared/foundations/`*
