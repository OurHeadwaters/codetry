---
tier: formal
source: CK-12 / OpenStax Calculus (CC BY)
---

# Dynamical Systems

**Formal definition:** A dynamical system is any system whose state evolves over time according to a fixed rule. In continuous time, the rule is a set of differential equations; in discrete time, it is an iterated map. The study of dynamical systems asks: What are the long-run behaviours available to this system? Which behaviours are stable? How does the system's eventual fate depend on its starting point?

**Key concepts:**
```
Vector field:   at every point in phase space, an arrow showing the direction
                and speed at which the state changes; the DE defines this field

Trajectory:     the path through phase space that a specific initial condition
                traces as time advances; determined entirely by the vector field

Fixed point:    a point where the vector field is zero — the system does not move
                (same as equilibrium point in phase-space language)

Stability:
  Stable (attracting):   nearby trajectories converge toward the fixed point
  Unstable (repelling):  nearby trajectories diverge away from it
  Saddle:                stable in some directions, unstable in others

Basin of attraction: the set of all starting states that eventually reach
                    a given attractor; basins can be bounded, unbounded,
                    fractal-edged, or interleaved with other basins

Sensitivity to initial conditions:
                Small differences in starting point → large differences in
                trajectory over time; hallmark of chaotic systems
```

**Three-body problem (intuition for sensitivity):**
```
Two-body (e.g. Earth + Sun):    integrable; closed elliptical orbits; stable
Three-body (e.g. add a Moon):   generally not integrable; no closed-form solution
                                 Small change in initial positions → wildly different
                                 long-run trajectories after enough time
                                 Structure persists (bounded region of space,
                                 conserved energy) but precise paths diverge
```

**Plain-language explanation:** A vector field is a map where every point in phase space has an arrow pinned to it, pointing in the direction the system will move next. Numerical integration — the technique behind most simulations — simply follows those arrows one small step at a time.

Basins of attraction divide phase space into territories: every starting point inside a basin eventually reaches the same attractor. Basins can share clean boundaries or can be tangled together in fractal patterns (a sign of chaos, where you cannot predict long-run fate from a coarse measurement of the starting state).

Chaotic systems are not random. They are deterministic — the same initial state always produces the same trajectory. But because the required precision of measurement grows exponentially with prediction horizon, long-run prediction becomes practically impossible. The three-body problem is the simplest physical example: three gravitating masses with no external forces, fully deterministic by Newton's law, yet generally unpredictable over long timescales.

**Conservation/invariant note:** Dynamical systems can have conserved quantities even when they are complex or chaotic. The total energy is conserved in an isolated system regardless of how complicated the trajectories become. Volume in phase space is conserved for Hamiltonian systems (Liouville's theorem) — trajectories may stretch and fold, but they cannot create or destroy "volume." This is what makes chaos structure-preserving rather than structure-destroying: the folding and stretching happens within a conserved container.

**Common misconceptions:** "Chaos means random." Chaotic behaviour is deterministic; the unpredictability comes from sensitivity to initial conditions, not from randomness in the rule. "If the system is chaotic, nothing can be predicted." Statistical and topological features — which attractor a system settles into, the long-run probability distribution over states, the topology of basins — remain predictable even when precise trajectories do not.
