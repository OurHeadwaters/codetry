# Resonant Field Simulation — Operational Status

**Record date:** 2 December 2026  
**Protocol:** Version 1, frozen by `docs/resonant-field-freeze-receipt.json`

## Source reconciliation

The receipt-pinned protocol brief has SHA-256
`28e8af139ab60039f8ba4d9a494d90c70344f2603f917b530a53f8a68ceffe7`.
Its receipt-matching Git revision is
`a39f8c6e0aa1f2af944fe759c0de987277277ba9`.

The later workspace brief had SHA-256
`779dce99b3959fff66aa72c2f48b7c62ea692b918cef3391a2fe0be090182dba`.
The difference from the receipt-pinned copy consisted of instructions for the
isolated tuning runner and a boundary statement for final evaluation. These
were operational additions, not changes to the model, tasks, measures, seeds,
thresholds, exclusions, or decision rules. They have been removed from the
frozen brief; the receipt was not edited or refreshed.

## Run status and evidence

- An earlier task description asserted that the A100 tuning grid had been run.
  The user clarified that they did not have the required A100 hardware, and no
  tuning archive or fit-level run records were found. Withdraw the run
  assertion; there is no evidence here that an A100 run occurred. Do not infer
  remote or provisioned hardware use without separate records.
- No tuning archive or fit-level run records were found in the workspace.
  Selected configurations, all required fits, exclusions, source/configuration
  identity, GPU and driver, timings, compute, memory, and failed fits therefore
  remain unverified.
- Runner provenance is unknown. The isolated runner exists in Git revision
  `2907926d3c027f6c44d1970656390254392b5034`, after the receipt-matching
  protocol revision, but the missing archive does not show whether it was
  actually used.
- No held-out manifest, held-out examples, or evaluation archive was found in
  the workspace. This does not establish whether any held-out evaluation was
  performed elsewhere; no held-out results are being asserted or included.
- The A100 hardware requirement remains the frozen protocol. Do not infer
  hardware compliance or completeness from the existence of runner code.

## Runner instructions

The supported development-only tuning entry point is:

```sh
python3 scripts/resonant_field_runner.py tune \
  --variant full --capacity 8000 --task context_selection \
  --output tuning-full-8000-context.json
```

The runner is intended to fail closed unless it can create its unprivileged
mount namespace and minimal chroot. Run the boundary checks before use:

```sh
python3 scripts/resonant_field_guard.py audit
python3 -m unittest scripts.test_resonant_field_seal
```

These instructions describe the available runner; they are not evidence that
the historical A100 grid used it. Final evaluation is not a runner mode and
must remain in its own authorized post-freeze environment.

## Package gate

The receipt-pinned source can be verified after restoring the brief, but the
review ZIP is withheld until the tuning archive is supplied and reconciled
against the locked matrix. Do not present a tuning result as complete,
reproducible, or confirmatory before that check. Keep any tuning archive
separate from the curated source ZIP when both can be released.
