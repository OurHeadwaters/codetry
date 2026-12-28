---
tier: formal
source: CK-12 / OpenStax Physics (CC BY)
---

# Phase Space

**Formal definition:** The phase space of a dynamical system is the mathematical space whose coordinates are all the variables needed to fully specify the system's current state. A single point in phase space encodes everything needed to determine the system's future evolution. The trajectory of the system through time traces a curve (or surface) in this space called a phase portrait.

**Key concepts:**
```
State variables:    the minimum set of quantities that fully describe the system
                    (e.g. position x and velocity v = dx/dt for a 1D particle;
                     angle θ and angular velocity θ̇ for a pendulum)

Equilibrium point:  a point in phase space where all derivatives are zero —
                    the system stays there forever if placed there exactly

Limit cycle:        a closed loop in phase space; the system returns to the
                    same trajectory repeatedly → a sustained oscillation

Attractor:          a region of phase space that nearby trajectories are drawn
                    toward over time (point attractor, limit cycle, strange attractor)

Basin of attraction: the set of all starting points whose trajectories eventually
                    reach a given attractor
```

**Pendulum phase portrait (worked example):**
```
State variables: θ (angle from vertical), θ̇ (angular velocity)
Phase plane axes: θ on horizontal, θ̇ on vertical

Undamped pendulum:
  Closed orbits (ellipses near origin) → periodic oscillation
  Separatrix (fish-eye boundary curve) → the boundary between swinging
    back-and-forth and spinning continuously overhead
  Two families of trajectories are qualitatively distinct;
    the separatrix is the dividing line

Damped pendulum (friction term −b·θ̇ added):
  Closed orbits become inward spirals
  All trajectories converge to the stable equilibrium at (0, 0)
  The equilibrium is now a stable spiral (attracting focus)
```

**Plain-language explanation:** Instead of plotting how angle or velocity changes over time on separate graphs, phase space puts both on the same picture at once. A single glance at a phase portrait tells you whether the system oscillates, whether it settles, and where the boundaries between different types of behaviour lie — all without solving the underlying differential equation analytically.

Equilibrium points appear as dots where all arrows (see *Vector Fields* in `dynamical-systems.md`) point away from, toward, or around them. A stable equilibrium has nearby trajectories spiralling in. An unstable equilibrium has nearby trajectories spiralling out. A centre has closed orbits that neither grow nor shrink.

**Conservation/invariant note:** In a conservative (no energy loss) system, the total mechanical energy is constant along each trajectory. Trajectories in the phase portrait are level curves of the energy function. Adding dissipation (friction, damping) breaks this symmetry: energy decreases along trajectories, so closed orbits become inward spirals until the system reaches the lowest-energy equilibrium.

**Common misconceptions:** "Phase space is abstract — it doesn't describe anything real." Phase space coordinates are directly measurable: for a pendulum, θ and θ̇ are angle and angular speed. "You need to solve the DE to draw the phase portrait." Phase portraits can be sketched qualitatively from the direction field (vector field) without any analytic solution.
