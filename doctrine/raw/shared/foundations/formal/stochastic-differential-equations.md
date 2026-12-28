---
tier: formal
source: CK-12 / OpenStax University Physics Vol. 2 (CC BY)
---

# Stochastic Differential Equations and the Ornstein-Uhlenbeck Process

**The core idea:** Most differential equations describe systems that evolve according to a deterministic rule — given the current state, the next state is fixed. But many real systems are also subject to continuous random perturbations: thermal noise, molecular collisions, unpredictable arrivals. A stochastic differential equation (SDE) adds a noise term to the deterministic rule, capturing the combined effect of a drift (the systematic tendency) and diffusion (the random jostling).

**The Wiener process (Brownian motion):**

The building block of all SDEs is the Wiener process W(t), also called Brownian motion.

```
Properties of a standard Wiener process W(t):
  W(0) = 0                        (starts at zero)
  W(t) − W(s) ~ N(0, t−s)        (increments are Gaussian with variance = elapsed time)
  Increments over non-overlapping intervals are independent
  W(t) is continuous but nowhere differentiable
    — it wiggles so fast at every scale that dW/dt does not exist in the classical sense

Intuition: a Wiener process is the continuous-time limit of a random walk.
  Take N steps of size ε at time intervals δt.
  As N→∞ and ε,δt→0 (with ε² ∝ δt), the path converges to W(t).
```

**The general SDE:**

```
dx = μ(x, t) dt + σ(x, t) dW

  x(t)       — the state of the system at time t
  μ(x, t)    — drift coefficient: the deterministic tendency (like the right-hand side of an ODE)
  σ(x, t)    — diffusion coefficient: the amplitude of the random noise at state x and time t
  dW         — infinitesimal increment of the Wiener process; informally, "the noise arriving
               in the next instant dt" with variance dt

The drift term μ dt pulls the system in a predictable direction.
The diffusion term σ dW kicks it randomly with standard deviation σ√dt.
```

**The Ornstein-Uhlenbeck (OU) process — mean-reverting noise:**

The most important SDE for systems that drift but are pulled back toward a reference is the Ornstein-Uhlenbeck process:

```
dx = α(R − x) dt + σ dW

  α > 0   — restore rate (mean-reversion speed): how strongly the system is pulled back toward R
  R       — the reference (long-run mean): the equilibrium the system tends toward
  σ       — noise amplitude: how much random perturbation arrives per unit time
  dW      — Wiener noise increment

Long-run behavior (stationary distribution):
  The OU process settles into a Gaussian distribution centered at R:
    x ~ N(R,  σ²/2α)   as t → ∞
  Variance σ²/2α: noisier systems (high σ) spread further from R;
                   stronger restore (high α) compresses the spread.

Solution from an initial condition x₀:
  E[x(t)] = R + (x₀ − R)·e^{−αt}       (expected value exponentially relaxes to R)
  Var[x(t)] = (σ²/2α)·(1 − e^{−2αt})  (variance builds up from 0 to σ²/2α)
```

**Plain-language explanation:** The OU process describes a system that is being tugged toward a home position (R) while simultaneously being jostled by random noise. Think of a ball on a spring in a bath of agitated water: the spring pulls it toward the rest position; the water molecules keep knocking it off course. The parameter α controls the spring stiffness (stronger pull back toward R); σ controls how hard the water is agitating.

The system never stays at R — the noise keeps pushing it away — but it never drifts far for long either, because the restore pull strengthens as the displacement grows. The long-run position is not a single point but a Gaussian cloud centered at R, with spread determined by the balance between noise and restore.

**Euler-Maruyama discretization — from SDE to update equation:**

A continuous SDE must be numerically approximated to compute. The simplest method is Euler-Maruyama:

```
Continuous OU process:
  dx = α(R − x) dt + σ dW

Euler-Maruyama discretization with step size Δt:
  x(t + Δt) = x(t) + α(R − x(t))·Δt + σ·√Δt·ε(t)

where ε(t) ~ N(0,1) is an independent standard normal random variable at each step.

Rearranging with Δt = 1 for clarity:
  x(t+1) = x(t) + α(R − x(t)) + noise

Expanding:
  x(t+1) = x(t) + αR − αx(t) + noise
          = (1 − α)x(t) + αR + noise
```

**Connection to the RealityCore update equation:**

The RealityCore equation `x(t+1) = x(t) + Δ(t) − λ·x(t) + α·(R − x(t))` is the Euler-Maruyama discretization of an Ornstein-Uhlenbeck process with an additional local-oscillation input:

```
RealityCore discrete form:
  x(t+1) = x(t) + Δ(t) − λ·x(t) + α·(R − x(t))

Continuous SDE form:
  dx = [−λx + α(R − x) + δ(t)] dt + σ dW

where:
  Δ(t)       = the local oscillation input (arriving event), ↔ δ(t) in the SDE
  λ           = leakage rate (state decay in the absence of input), ↔ −λx drift term
  α           = restore rate (strength of pull toward R), ↔ α(R−x) drift term
  R           = the slow reference (long-run mean), ↔ mean of the stationary distribution
  σ dW        = the background noise not captured by named events
```

The discrete RealityCore equation is not an approximation of the OU process — it IS the OU process, run one step at a time at whatever granularity the system is being updated. The formal SDE language makes explicit what the discrete version implies: a system with both systematic restore pull (the α term) and irreducible noise (the σ dW term), settling into a long-run distribution centered on R but with spread determined by the noise-to-restore ratio.

**Common misconceptions:** "Adding noise to a model is giving up on rigor." The noise term in an SDE is a structural description of irreducible uncertainty — molecular noise, event timing uncertainty, unmodeled micro-events — not a patch for ignorance. "Mean-reversion means the system always returns to R." The OU process returns to a neighborhood of R probabilistically, not deterministically. The restore pull competes continuously with the noise. Stronger noise → wider long-run spread around R, even with strong α.

**Conservation/invariant note:** The OU process has no conserved quantity in the classical sense, but its stationary distribution is an invariant measure: if the system starts in the Gaussian N(R, σ²/2α), it remains in that distribution for all future time. The mean R and the spread σ²/2α are the invariants of the long-run behavior.
