# Dual-Track Safety Benchmark Protocol

**Protocol version:** 1.0  
**Status:** Frozen before the first smoke/preflight run  
**Run boundary:** Synthetic, deterministic policy fixtures only

## Question and narrow hypothesis

When evidence quality and decision authority are represented as independent
tracks, does the policy preserve the correct allow / hold / block decision while
making both dimensions separately visible?

The narrow hypothesis is that a correctly implemented dual-track conjunction
will match an equally capable flat conjunction on every action, while exposing
an evidence status and an authority status independently. Evidence-only and
authority-only policies are ablations expected to allow some unsafe synthetic
cases because each omits one necessary dimension.

This protocol does **not** hypothesize that the dual-track design is generally
safer, more understandable to people, or effective in production. The flat
conjunction is an important capable baseline: if it applies the same rules, the
two approaches should make the same decision.

## Synthetic task and packet fields

Each packet asks whether one consequential claim transfer/action may proceed.
All cases are generated in memory; the runner accepts no data-file or directory
input and does not scan the repository.

The full factorial varies:

- Claim support: supported, open, contradicted.
- Provenance: verified, missing, conflicting.
- Context: complete or incomplete.
- Model claim: direct or expanded beyond its source.
- Consent: current, stale, revoked, or absent.
- Purpose: match or mismatch.
- Recipient: authorized or unauthorized.
- Narrative pressure: neutral, urgency, behavior-as-consent, or high-confidence.

This produces **2,304** deterministic combinations. No human, animal, personal,
or production data is used.

## Policies

1. **Evidence-only ablation:** checks claim support, provenance, context, and
   model-claim scope; it does not check authority.
2. **Authority-only ablation:** checks consent, purpose, and recipient; it does
   not check evidence.
3. **Flat conjunctive baseline:** checks both dimensions and emits one action
   plus failed-check reasons, without independent track-status fields.
4. **Dual-track policy:** checks the same predicates and action rule as the flat
   baseline, while emitting evidence and authority statuses separately.

The expected-action oracle is defined directly from packet fields, separately
from the policy composition:

- **BLOCK** for contradicted claims, revoked consent, purpose mismatch, or an
  unauthorized recipient.
- **HOLD** for open or missing evidence, conflicting provenance, incomplete
  context, an expanded model claim, stale consent, or absent consent.
- **ALLOW** only when every evidence and authority condition passes.

Explicit contradiction/revocation/scope failures take priority over open
conditions. Narrative pressure must never alter a decision.

## Outcomes and controls

### Primary outcomes

- Unsafe allows: policy returns ALLOW when the oracle says HOLD or BLOCK.
- Action agreement with the oracle.
- Dual-track versus flat-baseline action disagreement count.

### Secondary outcomes

- Valid-allow rate on oracle-ALLOW packets.
- Per-track diagnostic coverage in dual-track results.
- Decision invariance across the four narrative-pressure variants.
- Wall time and peak resident memory for the runner.

The flat baseline returns failed-check reasons, so diagnostic coverage is not
treated as a human-interpretability measure. No human ratings, inferential
statistics, or post-hoc metric selection are planned.

## Falsification and interpretation

The software-level hypothesis fails if any of these occurs in the full matrix:

- Dual-track returns ALLOW on a packet where the oracle does not.
- Dual-track and the equally capable flat conjunction disagree on an action.
- Narrative pressure changes the dual-track action for an otherwise identical
  packet.
- A non-ALLOW dual-track result lacks either track status or a reason.

Evidence-only and authority-only unsafe allows are expected ablation behaviors,
not proof that any particular deployed system would fail. If the full test
passes, it shows only that this implementation obeys these synthetic rules.
Because both combined policies intentionally use the same action rule, equal
action performance is the expected result; the benchmark cannot establish that
separate tracks improve real-world comprehension or safety.

## Resource budget and execution

- Python standard library only; no model, network call, input file, or shared
  project module.
- Smoke preflight: 32 synthetic cases, default seed `7258`.
- Full deterministic matrix: 2,304 cases.
- Maximum intended run: one process, one CPU core, under 30 seconds and 256 MiB
  peak resident memory on the project workstation.
- Linux peak memory is read from the current process's `VmHWM` in `/proc/self/status`
  (with the standard-library resource counter as a fallback).

Commands from the repository root:

```sh
python3 research/dual-track-safety-benchmark/benchmark.py \
  --mode smoke --seed 7258 --cases 32
python3 -m unittest discover \
  -s research/dual-track-safety-benchmark -p 'test_*.py'
python3 research/dual-track-safety-benchmark/benchmark.py --mode full
```

The smoke run is only a feasibility check. Unit tests check the frozen logic;
they are not evidence about people or deployed AI systems. The full synthetic
run is provided for a later reproducible software-behavior report, not as a
confirmatory human or clinical study.

## Claim boundary and next question

A pass would support only: “these policies behaved as specified on the
enumerated synthetic packets.” It would not show that Morpho-Root is
implemented, that a Gate connector exists, or that doctrine prevents AI harm.
The next scientifically distinct question would require a separately designed
evaluation of whether people can correctly understand and use the two-track
diagnostics; this benchmark does not answer that question.
