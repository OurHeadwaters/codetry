---
tier: formal
source: CK-12 / OpenStax Calculus (CC BY)
---

# Gradient Flow

**Formal definition:** Gradient flow is a differential equation of the form `dx/dt = −∇f(x)`, where f is a scalar function (a "landscape") and ∇f is its gradient (the direction of steepest ascent). The system moves continuously downhill — always in the direction of steepest descent — until it reaches a local minimum of f where the gradient is zero.

**Key equations:**
```
Gradient flow ODE:
  dx/dt = −∇f(x)
  (x is a parameter vector, f is the scalar loss/energy to minimise)

Discrete gradient descent (numerical integration, step size η):
  x(t+1) = x(t) − η · ∇f(x(t))
  (Euler method applied to the gradient flow ODE)

Stability condition (rough):
  η < 2/L    where L is the Lipschitz constant of ∇f
  (the curvature of the landscape near the minimum;
   violating this bound → divergence, not convergence)

Stiff ODE analogy:
  A "stiff" ODE has components that change at very different rates;
  the step size must be small enough to track the fastest component
  or the numerical scheme blows up — same constraint as η < 2/L
```

**Plain-language explanation:** Imagine a ball on a hilly surface released from rest. In gradient flow, the ball always moves in the direction of steepest descent at its current position — no inertia, no momentum, just downhill. It follows the gradient to a valley (local minimum) and stops.

Training a neural network is mathematically the same task: the "surface" is the loss landscape over the space of all possible model weights, and the goal is to find a valley — a set of weights that makes the loss small. The continuous-time view writes this as a gradient flow differential equation. Actual training uses discrete steps (gradient descent), which is a numerical integration of that ODE.

The connection to dynamical systems is direct: learning rate stability is ODE stability. Too large a step size (learning rate) means the discrete update overshoots the valley and bounces to a higher point on the other side — exactly what happens when you numerically integrate a stiff ODE with a time step that is too large. The math of "why large learning rates cause training to blow up" and the math of "why large integration steps cause ODE solvers to diverge" are the same constraint dressed in different vocabulary.

This is shared mathematical structure between physics and learning systems — not a metaphor, not mysticism. A physicist studying the dynamics of a dissipative system and an engineer tuning a neural-network training run are applying the same underlying theory.

**Conservation/invariant note:** Gradient flow continuously decreases f (the loss or energy) along trajectories: `d/dt f(x(t)) = ∇f · (dx/dt) = −|∇f|² ≤ 0`. f is a Lyapunov function for the system, guaranteeing convergence to a critical point (where ∇f = 0). In discrete gradient descent, this monotone decrease is only guaranteed when the step size is small enough — violating the step-size bound destroys the Lyapunov property and the system can diverge.

**Common misconceptions:** "Gradient descent finds the global minimum." It finds *a* local minimum — the one in the basin of attraction of the starting point. The loss landscape of a deep neural network has many local minima and saddle points; which one training converges to depends on the initialisation and the step size schedule. "Large learning rates always cause failure." Carefully controlled large learning rates can escape sharp minima and find flatter (often better-generalising) valleys — but this is a fine-tuned use of controlled instability, not a contradiction of the stability theory.
