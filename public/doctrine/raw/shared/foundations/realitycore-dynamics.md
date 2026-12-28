# RealityCore Dynamics

*Foundation document. Bridge entry connecting formal dynamical-systems concepts to the product's own language.*

---

## What this document is for

The formal corpus entries for differential equations, phase space, dynamical systems, and gradient flow describe the shared mathematical language under physics and learning systems. The Headwaters product already speaks fluently in the same language — attractor, drift, slow reference, sealed snapshot, zone field — without having named the formal roots explicitly.

This document is a translation layer. Someone who has just read the four formal entries can look here and see exactly where those concepts live in the product's design. Someone arriving from the product side can use this as a map to the formal substrate.

Reference: `docs/realitycore.md` for the full one-rule model.

---

## The RealityCore state equation as a discrete dynamical system

The RealityCore update equation is:

> x(t+1) = x(t) + Δ(t) − λ·x(t) + α·(R − x(t))

This is a **first-order discrete dynamical system** — an iterated map. At each step, the new state is computed from the current state by a fixed rule. The continuous-time analogue is a first-order linear ODE with a forcing term:

```
dx/dt = −λ·x + α·(R − x) + Δ(t)
      = −(λ + α)·x + α·R + Δ(t)
```

The continuous-time expression is an analogous linear ODE, not the same
discrete process. Its formal fixed point and stability properties depend on the
chosen coefficients and input.

| RealityCore term | Formal DE term | What it controls |
|-----------------|----------------|-----------------|
| λ (leakage) | decay rate | how fast the state drains toward zero when unforced |
| α (restore rate) | restoring coefficient | strength of pull back toward slow reference R |
| R (slow reference) | reference parameter | the value used in the restore term; not generally the equilibrium |
| Δ(t) (oscillation) | forcing function | the high-frequency external input |

For constant input Δ and λ + α ≠ 0, the ODE equilibrium is
`x* = (αR + Δ)/(λ + α)`. In the discrete rule, with constant Δ and fixed
parameters, the same value is a fixed point. With Δ = 0 this becomes
`x* = αR/(λ + α)`, not generally R. The discrete iteration converges to that
fixed point only when `|1 − λ − α| < 1` (equivalently, for real parameters,
`0 < λ + α < 2`). The continuous ODE is asymptotically stable when `λ + α > 0`.
These are properties of this scalar model, not of a person or community.

---

## Zone field as a local systems analogy

The Zone field (Zone 0 through Zone 5, plus the Aquifer) can be compared with a
phase-space picture as a local design analogy. The zones are not formally
defined state-space regions or basins of attraction by this equation:

- Zone 0 (Saltbox / Home) may represent durable household practice.
- Zone 5 (The Edge / Studio) may represent a more experimental work context.
- The Aquifer may represent shared substrate beneath the zones.

Gates and zone transitions are design concepts. They are not separatrices unless
a particular mathematical model defines a state space, vector field, and
separating boundary.

---

## Drift as a product-language mapping

**Drift**, in the product's language, can describe an account or practice
changing from its earlier reference. It is not a formal trajectory result of
the scalar equation unless the state, reference, and observations are
operationally defined:

- The parameter R is the model's reference input; the equilibrium is determined
  by the full equation and its coefficients.
- Founding Drift is a doctrine term for a reference changing under pressure;
  the equation alone does not identify coercion or establish that this occurred.
- The Mirror is a product readout. It is a phase-space point only when the
  relevant state variables and coordinates have been formally defined.

The distinction between temporary displacement and lasting change can be useful
for inquiry, but it requires observations over time; it is not inferred from a
single state value.

---

## Sealed snapshot as an attributed record

A sealed snapshot records a state or source at a particular time. It is not
automatically an initial condition for a predictive dynamical model.

A **Sealed Snapshot** in the product can support:

1. comparing a later account with an earlier record;
2. preserving the record's provenance and integrity; and
3. identifying disagreements or missing context for human review.

It does not prove the snapshot was complete, objectively correct, or a
mathematical initial condition. Integrity protection prevents silent edits; it
cannot recover information that was never recorded.

---

## Linear-update stability and the gradient-flow distinction

The scalar discrete update has multiplier `1 − λ − α` on its prior state.
With constant input and fixed parameters, its deviations from the fixed point
shrink only when `|1 − λ − α| < 1`.

This is not exactly a gradient-descent step toward R: the leakage term also
acts on x, and the equilibrium is `αR/(λ + α)` when Δ = 0. One can express the
affine rule as a contraction toward its actual fixed point under the stated
stability condition, but that mathematical rewriting does not make community
behavior a gradient flow.

The doctrine's account of pressure and maintenance is a social interpretation.
It is not a Lyapunov stability result unless an explicit state model and
candidate Lyapunov function are supplied and checked.

---

## Summary table

| Formal concept | RealityCore / product surface |
|----------------|-------------------------------|
| Differential equation | RealityCore state equation (x(t+1) = ...) |
| λ, α as ODE parameters | Leakage rate, restore rate |
| Model fixed point | `αR/(λ+α)` when Δ=0 and λ+α≠0 |
| Reference parameter | R in the restore term |
| Phase-space comparison | Zone field (local design analogy) |
| Separatrix / basin | Not defined by the current zone map |
| Drift | Product/doctrine term requiring attributed observations |
| Sealed Snapshot | Provenance-bearing record, not automatically an initial condition |
| Gradient flow | Not established for the full update rule as written |
| Discrete stability | `|1−λ−α|<1` for the scalar fixed-parameter update |

---

*Companion formal entries: `differential-equations.md`, `phase-space.md`, `dynamical-systems.md`, `gradient-flow.md` in `shared/foundations/formal/`. Full model: `docs/realitycore.md`.*
