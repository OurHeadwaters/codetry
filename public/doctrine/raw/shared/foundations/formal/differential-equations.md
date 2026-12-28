---
tier: formal
source: CK-12 / OpenStax Calculus (CC BY)
---

# Differential Equations

**Formal definition:** A differential equation is a relation that specifies how a quantity *changes* — it contains the quantity and one or more of its derivatives. Rather than saying "the value is X," it says "the rate of change of the value depends on the current value (and possibly time)." Solving a differential equation means finding the function whose rate of change matches the stated rule.

**Key equations:**
```
Simplest first-order linear DE:
  dy/dt = k·y
  Solution: y(t) = y₀ · eᵏᵗ   (exponential growth when k > 0, decay when k < 0)

Newton's second law as a DE:
  m · d²x/dt² = F(x, t)
  (acceleration is the second derivative of position)

Nonlinear pendulum (full equation):
  d²θ/dt² + (g/L)·sin(θ) = 0
  (θ = angle, g = gravitational acceleration, L = pendulum length)

Linearised pendulum (small angle, sin θ ≈ θ):
  d²θ/dt² + (g/L)·θ = 0
  Solution: θ(t) = A·cos(ωt + φ),  ω = √(g/L)
```

**Plain-language explanation:** Most physical laws are written as differential equations. Newton's second law says force equals mass times acceleration — acceleration *is* a derivative (the rate of change of velocity), making F = ma a differential equation in disguise. Radioactive decay says "the rate at which atoms decay is proportional to how many atoms remain" — that is `dN/dt = −k·N`, and its solution is the familiar exponential curve.

Many differential equations have no closed-form solution (no formula you can write in a finite number of symbols). This does not mean the behaviour is unknown. Geometric and qualitative methods — phase portraits, stability analysis, numerical integration — let you understand what the solutions do without ever writing them down. "Understand the equation" and "solve the equation" are different tasks. The first is almost always possible; the second often is not.

**Conservation/invariant note:** Many conservation laws emerge directly from differential equations. When a DE has a conserved quantity — a combination of the system's variables that never changes — that quantity is a first integral of the equation. For the undamped pendulum, the total mechanical energy E = ½mL²(dθ/dt)² + mgL(1 − cos θ) is such an integral: no matter how the pendulum swings, E stays constant. Finding conserved quantities is one of the most powerful tools in the qualitative study of DEs.

**Common misconceptions:** "If you can't solve a DE analytically, you can't understand it." In practice, most interesting DEs have no analytic solution — engineers and scientists reason from phase portraits, stability criteria, and numerical simulations rather than closed-form answers. "Differential equations are only for physicists." The same formalism describes population growth, drug concentration curves, economic dynamics, and neural-network training.

Most laws in this corpus are differential equations in disguise.
