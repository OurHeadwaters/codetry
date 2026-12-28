# CPU-Light FEP-Inspired Active-Sensing Study

**Protocol version:** 1.0.0  
**Status:** Protocol and implementation frozen for review; synthetic smoke tests
and a bounded CPU preflight are permitted. No confirmatory runs have been
performed.

## Question and claim boundary

This separate synthetic study asks:

> In a small binary-state sensing task with costly, noisy observations, does
> this explicitly specified expected-free-energy-inspired policy achieve
> higher net utility than a leaky recurrent evidence policy in a predeclared
> high-observation-cost condition?

The policy is not presumed to win. A negative or inconclusive result is a valid
outcome. Any positive result applies only to the code, parameter settings, and
synthetic task frozen here. It does not validate FEP as a universal theory,
show that brains minimize free energy, explain neural mechanisms or
consciousness, or establish a care or clinical outcome.

This experiment has separate source files, synthetic seed ranges, outputs, and
protocol. It does not import, call, inspect, or modify the resonant-field
study's simulator, training code, evaluation sources, custodian material, or
release receipt. It has no input-data path option and creates all trajectories
in memory. The runner reads only its named companion source files to verify
their hashes and writes to `generated-artifacts/fep-active-sensing/`.

## Task and generative model

The hidden state is binary, \(s_t \in \{0,1\}\). At each decision point, the
agent either stops and guesses the current state, or pays the condition's fixed
observation cost to receive one noisy observation. Each observation advances
the latent state first; the state flips with probability \(p_f\), then the
sensor reports it incorrectly with probability \(p_e\). There are at most four
observations. Correct guesses earn 1, incorrect guesses earn 0, and each
observation subtracts its cost from utility. The initial state is fair.

Agents use the fixed nominal model \(p_f=0.04,\ p_e=0.18\). They do not adapt
these estimates when the synthetic environment changes. All six policies see
the same per-episode latent trajectory and sensor sequence (common random
numbers); the policy's stopping decision determines which prefix it observes.
All posterior updates use Bayes' rule for the nominal model:

\[
\Pr(s=1\mid o) =
\frac{\Pr(o\mid s=1)\Pr(s=1)}
{\Pr(o\mid s=1)\Pr(s=1)+\Pr(o\mid s=0)\Pr(s=0)}.
\]

Before each query, the belief is predicted through the nominal flip process:
\(b' = p_f + (1-2p_f)b\).

The expected-free-energy and reward-only policies use exact binary Bayes
updates under this nominal model; those beliefs are approximate descriptions
of the environment when a condition changes its true transition or sensor
parameters. The recurrent baseline further compresses its history to a single
leaky log-odds state. The exact Bayesian reference is exact for its assumed
nominal generative model, not for a changed condition.

### Fixed evaluation conditions

| Condition | Actual flip probability | Actual sensor error | Cost per observation |
|---|---:|---:|---:|
| `nominal` | 0.04 | 0.18 | 0.06 |
| `volatile_transition` | 0.12 | 0.18 | 0.06 |
| `noisy_observations` | 0.04 | 0.30 | 0.06 |
| `high_observation_cost` | 0.04 | 0.18 | 0.16 |
| `model_mismatch` | 0.10 | 0.27 | 0.10 |

The cost-stress condition is primary. The other four conditions are reported
as descriptive robustness checks. These are fixed before any confirmatory
results are seen.

## Policies and controls

The policy set, listed without an assumed ranking:

1. **Expected-free-energy-inspired policy.** At every decision point, compare
   stopping now with a one-observation query followed by a best-guess decision.
   Lower score is preferred. For a query, the score is
   \[
   G_{\rm query} =
   \mathbb{E}[-\log P_C(o_{\rm terminal})]
   + \mathbb{E}[H(S\mid O)]
   + H(O\mid S)
   - I(S;O)
   + c.
   \]
   The stop score is expected preferred-outcome surprisal plus current state
   entropy. \(P_C(\mathrm{correct})=0.9\) and
   \(P_C(\mathrm{incorrect})=0.1\); entropies and surprisal use natural-log
   units; all three weights are 1. The query's terminal guess is the
   posterior-MAP state. `H(O|S)` is observation ambiguity, and `I(S;O)` is
   mutual information under the nominal model. The policy takes a query only
   when its score is strictly lower; it replans after each observation.
   This is the study's exact operational formula, not a claim that it is the
   only or canonical form of expected free energy.
2. **Reward-only, one-step policy.** Query if the expected increase in
   immediate classification accuracy after one observation exceeds its cost;
   otherwise stop. It does not use entropy or an epistemic term.
3. **Entropy-threshold policy.** Query while the predicted binary-state
   entropy exceeds a threshold. Choose one threshold from the frozen grid using
   development episodes only.
4. **Information-gain policy.** Query while the expected next-observation
   mutual information exceeds observation cost times a multiplier. Select the
   multiplier on development episodes only.
5. **Recurrent evidence baseline.** Maintain a scalar recurrent log-odds state:
   decay its prior log odds by a leak \(\lambda\), predict through nominal
   state volatility, and add the nominal sensor log-likelihood ratio. Query
   when its one-step expected accuracy increase exceeds cost times a multiplier.
   Select \(\lambda\) and the multiplier on a fixed development grid. This is
   a compact recurrent sequential policy, not a neural network.
6. **Exact Bayesian reference.** Use exact binary Bayesian filtering and a
   finite-horizon dynamic program over the remaining observation budget. It
   maximizes expected net utility under the nominal model. It is included as a
   capable reference and is not expected to be inferior. Under deliberate
   model-mismatch conditions it is exact for its assumed model, not an oracle
   for the changed environment.

The development sets are 16 fixed seed IDs, 100 episodes per seed, nominal
condition only. The fixed entropy, information-gain, and recurrent grids and
lexicographic tie-break are in
[`scripts/fep_active_sensing_protocol.json`](../scripts/fep_active_sensing_protocol.json).
The expected-free-energy score, reward-only rule, and exact-policy reference
have no tuned parameters.

## Evaluation, outcomes, and falsifiers

The confirmatory matrix contains 80 fixed evaluation seed IDs, 200 episodes
per seed per condition, all five conditions, and all six policies. Each seed,
condition, and episode is generated from a SHA-256-derived integer seed.
Development and evaluation IDs are disjoint. No primary-study seed material
is used. The complete schedule and generation contract are in the protocol
JSON.

**Single primary contrast:** mean paired net-utility difference
`expected_free_energy - recurrent_evidence` in `high_observation_cost`.
Aggregate episodes within each of the 80 seed IDs, then use 10,000 paired
bootstrap resamples over seed IDs, with analysis seed 83004. The registered
success rule requires a mean gain of at least 0.02 utility and a percentile
95% interval lower bound above zero. No interim inspection, outcome-driven
condition selection, or early stopping is allowed.

For every policy and condition, report:

- accuracy and net utility (accuracy minus observation costs);
- Brier score of the final probability assigned to state 1;
- observations per episode;
- paired net-utility difference from the exact Bayesian reference (descriptive
  reference gap; it can be negative in finite samples or under model mismatch);
- policy decision calls and operation counts as simple per-episode compute
  proxies; and
- measured wall time per episode plus total wall time, CPU time, and peak
  resident memory.

The three comparison policies and non-primary conditions remain descriptive;
only the single contrast above determines the registered primary result.
Results count against the narrow hypothesis if the success rule fails, if
expected-free-energy net utility is lower than the recurrent baseline in the
primary condition, or if apparent advantage appears only in an unregistered
condition or secondary outcome. Failure to meet the rule is not proof that all
FEP formulations fail.

## CPU budget, preflight, and commands

The runner uses Python's standard library only. The resource ceiling for both
preflight and a later confirmatory run is 1,800 CPU seconds and 512 MiB peak
resident memory. It runs serially on CPU; it does not use GPUs or parallel
workers. Preflight includes the registered development-grid selection, then
is bounded to 1,000 episodes per policy in each of the nominal and high-cost
conditions (12,000 policy-episodes total). The development-grid selection is
tuning-only and never uses evaluation seeds. Preflight records tuning time,
wall time, CPU time, peak RSS, and per-policy wall time per episode. Exceeding
either ceiling fails closed. Preflight success does not authorize or imply a
confirmatory finding.

From the repository root:

```sh
python3 -m unittest scripts.test_fep_active_sensing
python3 scripts/fep_active_sensing_runner.py --mode smoke
python3 scripts/fep_active_sensing_runner.py --mode preflight
```

The first two commands exercise deterministic synthetic behavior only. The
preflight writes a machine-readable resource report beneath
`generated-artifacts/fep-active-sensing/`; that directory is ignored by Git.
Only after the protocol and source freeze are reviewed and the preflight fits
the declared budget should the fixed matrix be run:

```sh
python3 scripts/fep_active_sensing_runner.py --mode confirmatory
```

That command verifies the companion freeze record before tuning or evaluation,
uses the fixed development grid, runs the full registered matrix, then writes
paired-seed CSV and JSON summaries. It accepts no data, manifest, seed-file,
or output-path argument. The freeze check names only the companion protocol,
simulator, runner, tests, and this document; it performs no directory search.
The companion scripts have no path-loading or data-discovery function.

## Limitations and next question

The state is binary and small; the sensor is stationary within each condition;
the agent knows observation cost and the nominal model; there is one sensor
type; and the recurrent baseline is deliberately a small leaky evidence
accumulator, not a trained neural architecture. The EFE score combines chosen
preference surprisal, state entropy, observation ambiguity, and information
gain with fixed unit weights. Other active-inference formulations and richer
policies could behave differently. Compute proxies are not hardware-independent
FLOP counts.

A successful result could motivate a separately preregistered question about
whether the result persists with a richer recurrent baseline or a different
predeclared observation-cost schedule. It would still test algorithms on a
synthetic task—not FEP in a brain, consciousness, or care outcomes.

## Freeze and separation record

The adjacent `fep-active-sensing-freeze.json` records SHA-256 hashes for the
protocol JSON, simulator, runner, tests, and this document. The runner checks
those exact files and the freeze fingerprint before any mode begins. To change
the experiment, make a dated, reviewed protocol revision and replace the
freeze record before any confirmatory run; changed or partial confirmatory
outputs must not be presented as the frozen study.
