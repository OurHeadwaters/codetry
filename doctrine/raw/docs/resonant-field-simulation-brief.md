# Resonant Field Simulation — Research Framing

*Standalone computational research brief · 30 November 2026*

## Purpose and claim boundary

This brief proposes a first-stage, fully synthetic computational test of a
narrow question: **does adding explicit oscillatory coordination and
activity-dependent presynaptic state to a recurrent network improve its ability
to select and integrate temporally structured signals, compared with strong
synaptic-network baselines under matched resources?**

The hypothesis is falsifiable. If the combined model does not reliably improve
held-out performance or robustness over capable baselines, or if any advantage
disappears under matched compute, ablation, or modest parameter changes, the
proposed computational benefit is unsupported for these tasks. A positive
result would support only the tested model's computational claim.

“Field” below means an explicitly defined, abstract coordination variable. It
does not mean that this simulation models a measured extracellular brain field.
The model is not a model of a specific person's cognition, a clinical or care
instrument, or a neural decoder, and it is not a test of consciousness. It
uses no human, animal, clinical, or personal data.

## What the existing sources say

These sources occupy different evidence layers; their shared vocabulary does
not make them converging evidence for a biological field theory.

| Source or layer | Classification | What it contributes — and does not establish |
|---|---|---|
| Neural synchrony and synaptic dynamics | **Established background, with limits.** Neural synchrony has been measured and associated with behavior; short-term synaptic plasticity includes activity-dependent changes in transmitter release and synaptic efficacy. | These are plausible components for computational models. Associations do not establish a universal function, and presynaptic dynamics are one part of synaptic computation, not an exclusive locus of intelligence. See [Harris & Gordon (2015)](https://doi.org/10.1146/annurev-neuro-071714-034111), [Fioravante & Regehr (2011)](https://doi.org/10.1016/j.conb.2011.02.003), and [Buchholz et al. (2023)](https://doi.org/10.1371/journal.pcbi.1011046). |
| “Analog Cognition and Consciousness” | **Research hypothesis / review.** Miller, Brincat, and Roy discuss bidirectional interactions between spiking and rhythmic activity and propose waves as organizers of neural information. | It motivates a computational question; it is not consensus proof that waves explain consciousness. The source doctrine's author line says “Ramanathan Roy”; the published article identifies **Jefferson E. Roy**. This brief uses the publication's attribution: [Miller, Brincat & Roy (2026)](https://doi.org/10.1523/JNEUROSCI.0711-26.2026). |
| [Aquifer Consciousness](aquifer-consciousness.md) | **Research hypothesis plus explicit analogy and refusal.** It presents waves as a possible within-brain organizer and distinguishes that account from Headwaters' membrane and watershed mappings. | It expressly does not establish a consciousness field, shared mind, consciousness sensing, or extra-dimensional access. Its discussion of Orch OR, IIT, and holography is not evidence for this simulation. |
| [Field Theory of Consciousness page](../artifacts/print-suite/src/pages/field-theory-of-consciousness.tsx) | **Attributed research hypothesis and care-design analogy.** The page attributes a coherent oscillatory field account to John and Prichep and maps chamber/reorganization language to the Basin and Fold. | The mapping is not a neural measure or validation of the field account. The page itself refuses a consciousness meter, shared thought, and literal family field. |
| Holographic Memory-Care Architecture | **Research hypothesis and care-design analogy.** It proposes that environmental and relational cues may be a variable in cue-dependent retrieval and orientation. | “Reference beam” and Kuramoto order are analogical labels, not a demonstrated biological beam, validated clinical measure, or proof that a memory is intact. |
| [The Simulation Trajectory](the-simulation-trajectory.md) | **Formal design proposal and project-status record.** It distinguishes physical simulations from human-centered records and locally defined models. | Rendering, live inputs, or visual resemblance do not validate a model. It does not describe a neural simulator. |
| The Knowing Field | **Project implementation, with proposed extensions.** Its current interaction surface records selections and derives a format signature from observable interaction patterns. | The signature is not a neural measurement, validated cognitive type, or consciousness measure. A neural input route is discussed as a possible future modality, not a built decoder. |
| [Intelligence Paths](the-intelligence-paths.md) | **Design taxonomy / formal analogy.** Its formats guide how tools might receive different forms of knowing. | The categories are not a validated neuroscience or psychometric model. |
| Avalon, Looking Glass, and Sovereign Ops | **Care-system design and implementation boundary.** Avalon's integration spec describes the consent and rendering seam; the table-top brief places Avalon and Looking Glass in separate spatial-display tracks. | The integration spec says its API surface is implemented while hardware SDK wiring is pending. These surfaces are optional renderers of consent-scoped records, not neural sensors or evidence of a shared or holographic mind. [Sovereign Ops invariants](sovereign-ops-invariants.md) govern consent, revocation, scoped visibility, provenance, human stewardship, and descriptive rather than coercive feedback. |

## Minimal model to test

Use a small recurrent population divided into two or more functional groups.
All model variants receive the same discrete event streams and produce the same
task outputs. The proposed full model has three interacting parts:

1. **Ordinary recurrent synaptic transmission.** Learned weights \(W_{ij}\)
   carry activity between units; recurrent state and nonlinear output dynamics
   support integration over time.
2. **Paired presynaptic rule (`u_j`, `x_j`; the model's two-state rule).**
   Each source unit \(j\) carries paired model states for utilization and
   available resources; the pair is shared across that unit's outgoing
   messages in this minimal architecture. This model term is distinct from
   Codetry's Both-States Test and Kit Frame's Hold Both States step.
   Between spikes separated by \(\Delta t\), utilization decays toward baseline
   \(U\) with time constant \(\tau_f\), and available resources replenish
   toward 1 with time constant \(\tau_d\). At a spike, update
   \(u_j\leftarrow u_j+U(1-u_j)\), transmit \(q_j=u_jx_j\), then update
   \(x_j\leftarrow x_j(1-u_j)\). The effective outgoing signal is
   \(s_jq_j\), rather than a fixed weight alone. This paired-state rule and
   source-unit granularity define the proposed computational architecture;
   they are not choices delegated to a reviewer. They are abstractions
   motivated by short-term facilitation and depression, not claims that
   biological synapses share one universal rule. A connection-specific state
   would be a distinct model variant, not a silent substitution.
3. **Oscillatory coordination.** Each group has a phase variable
   \(\phi_k\) with intrinsic frequency \(\omega_k\), coupling matrix \(A\),
   coupling strength \(K\), and phase noise:
   \(\phi_k(t+\Delta t)=\phi_k(t)+\Delta t[\omega_k+
   K\sum_l A_{kl}\sin(\phi_l-\phi_k)]+\sqrt{2D_\phi\Delta t}\xi_k\).
   Between groups, the bounded gain
   \(g_{kl}=1+\gamma\cos(\phi_k-\phi_l)\), \(0\leq\gamma\leq1\),
   modulates recurrent messages. \(K,\omega,\gamma,D_\phi\) and the
   coupling topology are fixed or learned according to a preregistered
   variant and reported. This models phase-dependent routing, not an
   electromagnetic field or biological ephaptic coupling.

The **computational hypothesis** is that the interaction of (2) and (3) can
improve population-level selection and temporal integration on tasks where
relevant signals arrive across time and distractors compete for processing. It
does not assume the effect will appear on generic tasks or that oscillations
alone are sufficient.

**Review materials:** `neuroscience-review-resonant-field-simulation.md` (internal reference, not in public set) is an
internal, literature-informed critique, not an independent review by a
credentialed neuroscientist. The publication-ready invitation in
`neuroscience-review-packet/` requests external challenge. The phase and
presynaptic variables remain computational abstractions; qualified neuroscience
review is still required before any biological study or biological claim.

## Comparison protocol

### Synthetic tasks

Generate all examples from documented algorithms and random seeds; use no
person-derived inputs or labels.

1. **Context-dependent stream selection.** A cue selects one of two
   interleaved streams. Each stream contains noisy, time-separated evidence;
   the model must integrate the selected stream over a delay and classify it
   while ignoring distractors from the other stream. Hold out cue/evidence
   combinations and delay lengths at test time.
2. **Temporal binding under distractors.** Two event types must be paired
   when they occur within a target lag window and in the correct stream.
   Distractor events, variable inter-event intervals, and jitter prevent a
   fixed-position lookup. Test on unseen lag values and new combinations of
   event order and distractors.

These tasks operationalize selection, temporal binding, and robustness. They
are deliberately synthetic and do not operationalize awareness, subjective
experience, memory in a person, or clinical function.

### Baselines and ablations

Compare at least:

- A strong gated recurrent baseline (GRU or LSTM) with static learned
  recurrent weights.
- A recurrent synaptic baseline with the same presynaptic short-term-plasticity
  state as the proposed model but no phase-dependent coupling.
- The full oscillatory-plus-presynaptic-state model.
- Factorial ablations: phase coupling removed (\(K=0\) and \(\gamma=0\));
  presynaptic state frozen (\(u\) and \(x\) held constant); both removed; and,
  where useful, phase-only and presynaptic-state-only variants.

The baseline must be allowed recurrent gating and a fair hyperparameter search;
the proposed model must not win simply because the baseline is underpowered.
For every comparison, match input/output access, data, optimizer and tuning
budget, training examples, stopping rule, and random-seed schedule. Report
trainable parameters and measured training/inference operations. Compare at
multiple capacity points, adjusting widths to keep parameter counts within 5%
and training compute within 10% where feasible; disclose any unmatched
comparison rather than treating it as decisive.

Split by generator seed and latent rule combination, not by randomly dividing
near-duplicate examples. Keep the final test generators sealed until all
architectures, parameter ranges, exclusions, and outcomes are fixed. Run at
least 20 paired initialization/data seeds per condition. Publish code,
generator definitions, configuration, and negative as well as positive
results if a later runnable study is authorized.

## Locked execution protocol (version 1)

**Status: protocol frozen; simulator and generators implemented; no research
fits or held-out evaluations have been run.**
This section resolves open choices for the first study and supersedes the
earlier 20-seed minimum and any non-exact examples or alternatives above. It
must be frozen before model implementation or held-out seed access. Changes
after implementation begins require a dated amendment; changes after
held-out access make affected results exploratory, not confirmatory.

RealityCore is not a model component, input, target, or interpretation layer
in this study. It is an authored classical systems model, not a validated
neural mechanism or predictor of living systems. Adding it would change the
research question and confound this narrow architecture comparison. It may
motivate a separately specified study, but cannot explain or validate results
from this protocol.

### Fixed model and ablations

Use discrete bins of \(\Delta t=1\), two functional groups, and identical
input/output access for all variants. Inputs are processed sequentially; the
final-bin logits predict the binary label. Recurrent variants use
\[
h_t=0.8h_{t-1}+0.2\tanh(W_{in}z_t+W_{rec}m_{t-1}+b).
\]
Use tanh, no batch normalization, no auxiliary losses, and split hidden units
equally between groups. Initialize \(h_0=0\). The gated recurrent comparator
is a standard GRU with one update per bin and zero initial hidden state.
Use a seven-channel one-hot input at each bin: no-event, cue-0, cue-1, and
the four stream/type combinations. For stream selection, type means evidence
bit 0 or 1; for temporal binding, it means event A or B. Use two output
logits. Initialize input/output matrices with Xavier uniform, recurrent
matrices orthogonally with gain 0.9, and biases at zero; initialize the GRU
update-gate bias to 1 and its other biases to zero. Apply configured dropout
only to the input one-hot sequence, with one locked mask per sequence; no
recurrent-state dropout. Clip the global gradient norm at the configured
threshold. Train one task-specific fit at a time; primary-task tuning and
evaluation alone determine confirmatory claims. Apply the same fixed training
procedure to the secondary task, whose outcomes remain descriptive.
For the GRU, use gate order reset/update/new and equations
\(r_t=\sigma(W_{ir}v_t+b_{ir}+W_{hr}h_{t-1}+b_{hr})\),
\(u_t=\sigma(W_{iu}v_t+b_{iu}+W_{hu}h_{t-1}+b_{hu})\),
\(n_t=\tanh(W_{in}v_t+b_{in}+r_t\odot(W_{hn}h_{t-1}+b_{hn}))\), and
\(h_t=(1-u_t)\odot n_t+u_t\odot h_{t-1}\), where \(v_t\) is the input
one-hot vector.

Presynaptic state is per source unit, initialized \(u=U=0.20,\ x=1\), with
fixed \(\tau_f=5\) bins and \(\tau_d=20\) bins. Each bin, first compute
\[
u^- = U+(u-U)e^{-1/\tau_f},\qquad x^- = 1-(1-x)e^{-1/\tau_d}.
\]
If \(a_j=\mathbf1[h_j>0]\), set \(u=u^-+U(1-u^-)\),
\(q_j=ux^-\), and \(x=x^-(1-u)\). Otherwise set \(u=u^-,x=x^-,q_j=U\).
Transmit \(m_j=h_jq_j\); silence cannot create a signal.

Use exactly two phases, independently initialized uniformly on \([0,2\pi)\):
\(\omega_1=2\pi/12,\ \omega_2=2\pi/10,\)
\(A=\begin{bmatrix}0&1\\1&0\end{bmatrix},\ K=0.15,\gamma=0.50,\)
and \(D_\phi=0.02\). Advance once per bin by the Euler–Maruyama equation
above, with independent standard-normal noise per group and bin. Apply
\(g_{kl}=1+\gamma\cos(\phi_k-\phi_l)\) only to recurrent messages crossing
groups; do not scale within-group messages. These constants are fixed, not
learned or tuned. Robustness shifts are one-at-a-time \(\pm25\%\) changes to
\(K,\gamma,\omega_2-\omega_1,\tau_f,\tau_d,D_\phi\), with
\(\gamma\in[0,1]\). For a frequency-gap shift, keep the mean frequency fixed
and scale the gap symmetrically around it. No other parameter perturbation is
confirmatory.

The synaptic-only baseline is the phase-removed variant: same recurrent update
and dynamic presynaptic state, but \(K=0,\gamma=0\). The
presynaptic-state-removed (phase-only) ablation retains phases/gains but fixes
\(q=U\). The both-removed ablation fixes \(q=U\) and has no phase gain. These
are the only confirmatory variants; input/output access, data, and optimizer
are unchanged.

Use trainable-parameter targets of 8,000 and 32,000, counting weights,
biases, and embeddings, but not fixed constants or random initial state.
For each non-GRU recurrent model, \(P(H)=H^2+10H+2\); use widths \(H=84\)
(\(P=7,898\)) and \(H=174\) (\(P=32,018\)), split equally between groups.
For the GRU with separate input/recurrent biases, \(P(H)=3H^2+29H+2\); use
\(H=48\) (\(P=8,306\)) and \(H=98\) (\(P=31,656\)). A comparison is
resource-matched only if parameter count is within 5% and measured training
FLOPs within 10%; unmatched comparisons are disclosed and non-decisive.
Compute each difference relative to the comparator's parameter count or
FLOPs. FLOPs include forward/backward passes, optimizer updates, and evaluated
sequence bins.

### Fixed generators and split

All data are procedural, with no person-derived input, labels, or pretrained
weights. Integer ranges are inclusive. Within every training batch of 64,
labels are balanced exactly (32 per label); within each 10,000-example
evaluation set they are balanced exactly (5,000 per label). Other discrete
draws use the distributions below.

1. **Context-dependent stream selection (primary).** Draw binary label \(y\)
   and cue \(c\) independently and uniformly. Make two streams with eight
   evidence bits each. In the cued stream each bit equals \(y\) with
   probability 0.65; the other stream has independent fair bits. Uniformly
   shuffle the 16 event order, encode each as \((stream,value)\), present the
   cue at bin 0, and draw event locations without replacement from bins
   \(1,\ldots,T-1\); other bins are no-event. Training \(T\) is uniform in
   {48,64,80}; held-out \(T\) is in {96,112,128}. Predict \(y\) from the
   final bin. Define the canonical evidence tuple as
   `(label,cue,cued-stream-bits,uncued-stream-bits)`, with each bit string in
   generated order before event interleaving. Hash its UTF-8 encoding with
   SHA-256 using prefix `resonant-field-v1|`. Tuples whose first digest byte
   modulo 5 is 0–3 are training-eligible; remainder 4 is held-out-only.
   Draw from the base generator above and reject tuples assigned to the other
   split; refill each label quota to preserve exact label balance. The
   resulting cue/evidence distribution is the explicitly conditioned base
   distribution. This prevents a tuple crossing train/test. Held-out uses
   only \(T\in\{96,112,128\}\).
2. **Temporal binding under distractors (secondary).** Draw relation label
   \(y\) and target stream uniformly. Select the lag from the label's range
   below and event order uniformly. Draw the earlier event's bin uniformly
   from 2 through \(T-18\), place the later event at earlier-bin + lag, then
   add independent integer jitter in [-1,1] to both events; reject and
   resample any collision or position outside [1,T-1]. Add a uniformly drawn
   number of distractors. For each, draw event type (A/B), stream, and bin
   uniformly; sample bins without replacement and exclude target-event bins.
   Training length \(T\) is uniform in {48,64,80}; positive lag is uniform
   in 2–6 and negative lag in 10–14. Held-out \(T\) is uniform in
   {96,112,128}, positive lag in 7–9, negative lag in 15–17, and distractor
   count in 9–12; training distractor count is uniform in 0–8. Labels are
   balanced.

The three primary-task robustness conditions are: (a) longer delay,
\(T\in\{144,160,176\}\); (b) independent event-location jitter uniform in
[-3,3] plus independent 0.10 bit-flip noise on both streams; and (c) 12
fair-bit distractor events added to the uncued stream. For jitter, resample
any sequence whose events collide or leave valid bins. For added distractors,
sample 12 distinct unoccupied bins uniformly without replacement. Generate
10,000 examples per seed and condition. Correlated input noise and burst
dropout are exploratory only, not confirmatory. The binding task cannot
replace the primary outcome.

Keep data-generation and model-initialization RNG streams separate. The public
development generator seeds are the integers 11000–11031. Use tuning data
seeds 12000–12002 and initialization seeds 13000–13002 for the three fits per
candidate; share these seeds across variants and capacities. Final pair IDs
are 0–79; pair \(i\) uses training-data seed 14000+\(i\), initialization
seed 15000+\(i\), and a distinct held-out generator seed from the sealed
manifest. Share training seeds and generated test examples across model
variants/capacities within each pair. Training never receives a held-out
generator seed or held-out example. An independent custodian records a
SHA-256 commitment to the 80 distinct unsigned 32-bit held-out generator
seeds before model implementation. The commitment is recorded in
[`resonant-field-seed-commitment.sha256`](resonant-field-seed-commitment.sha256);
it hashes the exact canonical UTF-8 JSON bytes with sorted keys, compact
separators, and no trailing newline (`{"seeds":[...],"version":1}`). The
manifest remains in custodian-controlled storage outside both the repository
and the tuning workspace. Run
`python3 scripts/resonant_field_guard.py audit` before any experiment and
freeze that guard, the analysis script, and the generator tests before tuning.
The audit confirms that the committed analyzer reads only its completed CSV
input and imports no training, generator, or hidden-data code. The repository
now contains the locked model, deterministic generators, and training
utilities. Training and tuning use explicit public seeds; the utilities do not
load the custodian manifest. Held-out generation requires an explicit seed
from the separate final-evaluation caller. Keep the manifest and generated
held-out examples outside the training and tuning environments. The analyzer
audit does not substitute for enforcing that environment boundary in external
experiment infrastructure.

**Release point:** only after the model, all primary and secondary
configurations, exclusions, generator, and analysis are frozen and
hash-recorded may the custodian release the manifest to the final-evaluation
environment. The committed
[`resonant-field-freeze-receipt.json`](resonant-field-freeze-receipt.json)
records SHA-256 hashes for the model/configuration, exclusions, generator, and
analysis source files, an `initial_components` hash snapshot, and an
append-only `amendments` history. Each amendment records its ISO date, a
concise rationale, `approval_status: "approved"`, and the SHA-256 hashes of
its affected frozen files. If an active hash differs from its initial hash,
the verifier requires a matching approved amendment. Do not add an amendment
until the protocol change has been approved and the active receipt hashes have
been updated. An amendment record must not contain seed values, manifest data,
held-out results, or numeric values in its rationale. Do not add unapproved
drafts to the release receipt. Historical amendment hashes remain unchanged;
for each file, its newest amendment must match that file's hash in the active
receipt.
Before evaluation, verify the receipt and manifest together with
`python3 scripts/resonant_field_guard.py verify <custodian-manifest-path>`.
The verifier refuses release if the receipt is missing, malformed, incomplete,
or out of date with any frozen source file, or if any amendment is unapproved
or its newest affected-file hashes do not match the active receipt. A
changed frozen source requires a newly reviewed and recorded freeze before
evaluation access.
The verifier refuses a manifest located inside this repository and prints
only its count and digest. The manifest may then be used by final evaluation,
but never supplied to training or tuning. No held-out runs, summaries,
seed-specific debugging, or interim results are allowed before this release.
In the analysis CSV, held-out `seed` is the public pair ID 0–79, not the
concealed generator seed.

### Tuning, power, and compute

For each variant and capacity, evaluate the same 24 configurations using
three fixed training fits per configuration. The grid is the full Cartesian
product of learning rate \(\{10^{-4},3\cdot10^{-4},10^{-3}\}\), weight decay
\(\{0,10^{-4}\}\), dropout \(\{0,0.1\}\), and gradient-norm clipping
\(\{1,5\}\). Use AdamW, batch size 64, shuffled batches, and cross-entropy.
Candidate order is lexicographic. Train at most 8,000 updates per fit; choose
by mean development balanced accuracy, breaking ties by grid order. No early
stopping or additional model-specific search is allowed.
Repeat this full grid separately for temporal binding with the same public
development and training seeds. Secondary-task selection never changes the
primary-task configuration or confirmatory decisions.

Final evaluation uses the selected configuration and all 80 paired held-out
seeds, with at most 30,000 updates per fit. Checkpoints are fixed at 10k,
20k, and 30k updates; select using mean development balanced accuracy only,
breaking ties toward the earlier checkpoint. Held-out metrics cannot select
a checkpoint, seed, width, threshold, or model.

Assume paired-seed standard deviation 0.05 and minimum relevant difference
0.02 balanced-accuracy points. Eighty paired seeds are intended to provide
at least 90% power for a two-sided paired test at \(\alpha=0.05\) under a
normal approximation. This is an assumption, not a guarantee; report
observed paired dispersion and interval. Do not change seed count or
threshold after outcomes are seen.

The global cap is 120 wall-clock GPU-hours on one A100-80GB device, including
failed fits, both capacities, both task-specific tuning runs, and robustness
conditions; do not parallelize
across GPUs. Use that same device for every fit. If it is unavailable, do not
substitute hardware without a dated amendment before implementation. Record
GPU/driver, elapsed accelerator time, examples, updates, peak memory,
parameter count, estimated/measured FLOPs, and CPU time for every fit. Stop
at the cap; do not drop variants, capacities, seeds, or conditions. If the
matrix is incomplete at the cap, report it as incomplete, not confirmatory.
A fit exceeding its update or compute limit is excluded and documented, not
rerun with a larger allowance.

### Frozen outcomes and exclusions

The sole primary outcome is held-out balanced accuracy on context-dependent
stream selection at the 8,000-parameter target. The primary contrast is the
full model versus the better of GRU and synaptic-only, selected using
development balanced accuracy only. A primary claim requires an absolute
gain of at least 0.02, a paired 95% bootstrap interval with lower bound
above zero, and resource matching. Use 10,000 paired-seed bootstrap
resamples with replacement and fixed analysis RNG seed 7204. Use only the
committed script [`scripts/resonant_field_analysis.py`](../scripts/resonant_field_analysis.py);
do not substitute metrics or analysis after outcomes are visible.

The combined-mechanism claim additionally requires the full model to exceed
both phase-removed and presynaptic-state-removed variants by at least 0.01
on the primary outcome, with both paired 95% interval lower bounds above
zero; apply Holm correction to those two p-values. The full model must also
show positive advantage over the development-selected baseline in at least
two of the three robustness conditions; report all paired intervals and
Holm-adjust the three one-sided tests. Balanced accuracy alone is
confirmatory. Error rate, calibration, learning curves, secondary-task
scores, internal-state diagnostics, and extra perturbations are descriptive
or exploratory.

Exclude only fits with non-finite logits, a recorded process/hardware
failure before the update limit, or a violation of the locked I/O contract.
Exclude the paired seed from all compared variants for that contrast, report
reason and count before aggregate outcomes, and do not replace it. Do not
exclude low scores, outliers, failed convergence, or unexpected dynamics.
No interim inspection or early success stopping is allowed. If any final
evaluation fit is excluded, remove that pair for every variant and condition;
if fewer than 80 complete pairs remain, report the evaluation as incomplete
and make no confirmatory claim. If a tuning candidate is incomplete, the
locked tuning matrix is incomplete and no confirmatory evaluation begins.

The analysis CSV has one row per
`split,seed,capacity,variant,task,condition`, plus
`balanced_accuracy,parameter_count,training_flops`; split is `development`
or `heldout` and scores are fractions in [0,1]. The script derives
resource-match status from the recorded parameter counts and training FLOPs
for each pair. Variant labels are `full`, `gru`, `phase_removed`,
`presynaptic_removed`, and `both_removed`;
task is `context_selection`; conditions are `primary`, `long_delay`,
`jitter_noise`, and `high_distractor`. Development scores are averaged over
the three fixed tuning fits for each generator seed before entering the
analysis table. Freeze and test this script and all generator tests before
tuning starts. The analyzer rejects any confirmatory matrix that is missing
a capacity, variant, condition, or public pair ID, or contains a concealed
generator seed in place of a public pair ID; it performs this whole-matrix
check before printing analysis output.

### Outcomes and preregistered decision rule

Choose one primary task and primary score before opening the held-out set.
Report balanced accuracy, error rate, calibration, and learning curves, but do
not promote a secondary metric after seeing the results. Also report:

- Generalization on the held-out seed, lag, delay, and cue/evidence
  combinations.
- Performance as independent and correlated input noise, event-time jitter,
  phase noise, burst dropout, and distractor density increase.
- Degradation curves under modest parameter shifts, including
  \(\pm25\%\) around the declared coupling, frequency, and presynaptic
  recovery settings.
- Ablation effects and whether predicted internal phase alignment and
  presynaptic state changes occur when the model succeeds. These diagnostics
  explain the model; they are not success criteria by themselves.

One concrete preregistration rule is: on the primary held-out task, require at
least a **2 percentage-point absolute gain in balanced accuracy** over the
best matched baseline, with the lower bound of a paired 95% confidence interval
above zero, across the predeclared seed set. In addition, the full model must
retain a positive advantage on at least two predeclared out-of-distribution or
noise conditions. To support the combined-mechanism claim, the full model must
also exceed both the field-removed and presynaptic-state-removed ablations by
at least 1 percentage point, with paired confidence intervals reported.
Treat these thresholds as decision rules to commit before testing, not as
established scientific standards. Correct for multiple comparisons on any
additional confirmatory claims.

### Failure criteria

The hypothesis is not supported for this test if any of these apply:

- The full model has no reliable held-out advantage over a capable,
  resource-matched baseline.
- The advantage vanishes when training compute, parameter count, or tuning
  opportunity is matched.
- The advantage appears only on training-like examples, a single chosen
  illustration, or one narrow hand-tuned parameter setting.
- Removing either proposed component leaves the result unchanged, or the
  benefit is explained by an unreported difference in capacity, optimization,
  or input access.
- Performance gains collapse under modest phase, timing, noise, or parameter
  perturbations while the baseline remains stable.
- Only a visually compelling phase pattern, fitted waveform, or
  post-hoc-selected metric improves.

Do not describe a failed comparison as proof that oscillations or presynaptic
state never matter. It would falsify or weaken this model's specified
computational claim under the tested task and resource range.

## What a result could justify

A replicated result meeting the preregistered rule would justify a **next
computational and neuroscience question**, not an inference about consciousness:
does the model's predicted interaction between phase alignment and
activity-dependent presynaptic state correspond to a discriminating,
independently testable neural-circuit prediction, beyond a comparably specified
synaptic-only account?

Before any later biological study, the proposed variables would need defensible
mapping to measurable neural quantities, predictions fixed independently of
the simulation's held-out result, review by relevant neuroscience experts, and
appropriate ethical and institutional approval. A simulation win alone is not
that evidence. The claim ceiling remains:

- **Could support:** this explicit architecture performs a defined synthetic
  computation better or more robustly under the preregistered conditions.
- **Could motivate:** testing a discriminating circuit-level prediction with
  independent neural evidence.
- **Could not establish:** that presynaptic dynamics are the locus or basis of
  intelligence; that oscillations alone explain cognition or consciousness;
  that a biological field mechanism exists; that consciousness is a field,
  shared, or holographic; that any person is experiencing a particular inner
  state; or that current AI is limited or stalled because it lacks this
  mechanism.

## Care continuity and spatial systems: application layer only

The Holographic Memory-Care brief motivates
a separate, testable care-design question: whether person-chosen,
environmental or relational cues can support orientation, retrieval, or
participation under defined conditions. That hypothesis would require its own
ethical, clinical, and care evaluation; this simulation supplies no evidence
for it. Person-authored context and ways of knowing remain valuable design
requirements regardless of the neural model's outcome.

The Knowing Field currently uses observable interaction
patterns, not neural signals. The [Intelligence Paths](the-intelligence-paths.md)
are a design taxonomy, not latent neural variables in this model.

Avalon and Looking Glass belong downstream as optional, hardware-agnostic
renderers of consent-scoped content under Sovereign Ops. They are not inputs to
the simulation, neural sensors, or evidence for a holographic mind. Any later
care-facing use must preserve the person's authorship and provenance;
self-affirmed, purpose-scoped consent; current revocation checks; the ability
to dim, exit, or withdraw without penalty; and a prohibition on inferring or
scoring inner states. A renderer shows only what its authorized source
provides; it does not create a neural measurement or new authority.

## Source map

- [Aquifer Consciousness](aquifer-consciousness.md) — physics anchors,
  Headwaters mappings, and refused boundaries.
- [Field Theory of Consciousness page](../artifacts/print-suite/src/pages/field-theory-of-consciousness.tsx)
  — attributed field hypothesis and its care-design mapping.
- Holographic Memory-Care Architecture
  — reference-support hypothesis and clinical claim limits.
- [The Simulation Trajectory](the-simulation-trajectory.md) — model-first,
  rendering-second and simulation status boundaries.
- The Knowing Field and
  [Intelligence Paths](the-intelligence-paths.md) — interaction-based
  implementation and design taxonomy.
- Avalon Integration Spec,
  Avalon Table-Top context,
  Sovereign Ops Table-Top, and
  [Sovereign Ops Invariants](sovereign-ops-invariants.md) — renderer,
  consent, provenance, revocation, and exit boundaries.
- Non-adversarial AI Continuity Contract
  — person authority, uncertainty, refusal, and exit principles.
- Neural background: [Harris & Gordon (2015)](https://doi.org/10.1146/annurev-neuro-071714-034111);
  [Fioravante & Regehr (2011)](https://doi.org/10.1016/j.conb.2011.02.003);
  [Buchholz et al. (2023)](https://doi.org/10.1371/journal.pcbi.1011046);
  and the review [Miller, Brincat & Roy (2026)](https://doi.org/10.1523/JNEUROSCI.0711-26.2026).

*Scope note: implementation now provides the locked synthetic model, generators,
and training utilities. No protocol fit or held-out evaluation has run. This
does not alter cited doctrine, indexes, or partner surfaces, or
implement a neural interface.*
