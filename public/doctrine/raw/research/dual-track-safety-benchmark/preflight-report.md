# Dual-Track Safety Benchmark — Preflight Report

**Run type:** bounded smoke / feasibility check  
**Seed:** `7258`  
**Cases:** 32 synthetic packets  
**Confirmatory evidence:** none

## Resource use

- Wall time: **0.002953 seconds**
- Peak resident memory: **16.082 MiB**
- Dependencies: Python standard library only
- Network, model calls, repository scanning, and source-data files: none

## Smoke observations

- Expected actions in this sample: 4 allow, 13 hold, 15 block.
- Dual-track and flat-conjunctive actions differed on **0 of 32** cases.
- Unsafe allows: **0** for both combined policies.
- Narrative-pressure decision changes: **0**.
- Dual-track status/reason coverage: **32 of 32**.
- Evidence-only and authority-only ablations each made 6 unsafe allows in this
  sample because each omits one required dimension.

These counts describe only the seeded smoke sample. They do not estimate
real-world error rates, show that one architecture is safer in general, or
validate the doctrine. The seven-test software suite separately traversed all
2,304 synthetic combinations to verify the stated action invariants; that is
implementation conformance testing, not a human or real-world study. The
full-run command remains available for a complete machine-readable report.
