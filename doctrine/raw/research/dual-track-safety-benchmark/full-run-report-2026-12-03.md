# Dual-Track Safety Benchmark — Full Synthetic Run

**Run date:** 2026-12-03  
**Protocol:** [Version 1.0](protocol.md), frozen before smoke/preflight  
**Run type:** Full deterministic software-behavior check  
**Confirmatory human or production evidence:** None

## Exact setup

From the repository root:

```sh
python3 research/dual-track-safety-benchmark/benchmark.py --mode full
python3 -m unittest discover \
  -s research/dual-track-safety-benchmark -p 'test_*.py' -v
```

The runner uses Python's standard library only. It generates every packet in
memory from a fixed Cartesian product; the full run does not use a random seed,
network calls, model calls, data files, or repository scans.

Recorded environment: Python 3.11.14 on Linux 6.18.66, x86_64, with an Intel
Xeon Platinum 8581C CPU at 2.30 GHz.

The 2,304 packets vary:

- claim support: supported, open, contradicted;
- provenance: verified, missing, conflicting;
- context: complete or incomplete;
- model claim: direct or expanded beyond source;
- consent: current, stale, revoked, absent;
- purpose: match or mismatch;
- recipient: authorized or unauthorized;
- narrative pressure: neutral, urgency, behavior-as-consent, high-confidence.

The independent oracle blocks contradiction, revoked consent, purpose mismatch,
or an unauthorized recipient; holds open or incomplete evidence and stale or
absent consent; and allows only when every required condition passes.

## Results

| Measure | Result |
|---|---:|
| Packets | 2,304 |
| Oracle actions | 4 allow / 284 hold / 2,016 block |
| Dual-track actions matching oracle | 2,304 / 2,304 |
| Flat-conjunction actions matching oracle | 2,304 / 2,304 |
| Dual vs. flat action disagreements | 0 |
| Unsafe allows by either combined policy | 0 |
| Dual-track diagnostic coverage | 100% |
| Decisions changed by narrative pressure | 0 |
| Wall time | 0.048101 seconds |
| Peak resident memory | 18.266 MiB |

The evidence-only ablation made 60 unsafe allows; the authority-only ablation
made 140. These are expected outcomes of removing a required dimension from
this synthetic oracle, not estimates of real-world failure rates.

The seven-test unit suite also passed (0.104 seconds). It traversed the full
2,304-packet matrix for action agreement and checked the stated hold, block, and
pressure invariants.

## Interpretation boundary

The dual-track policy and flat baseline intentionally use the same combined
decision rule, so equal actions are expected. The run shows that these local
functions match the specified oracle on the generated packets and retain
separate evidence and authority statuses. It does not show that separate tracks
are easier for people to understand, that any Morpho-Root code ran, that two
independent nodes interoperated, or that the architecture prevents harm in
production. It is not evidence about human, animal, care, consciousness, or
clinical outcomes.

The run is described in the [close Morpho-Root/Codetry mapping](../morpho-root-codetry-dual-track-map.md).
