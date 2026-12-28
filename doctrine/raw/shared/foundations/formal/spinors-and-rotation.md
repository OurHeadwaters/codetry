---
tier: formal
source: CK-12 / OpenStax University Physics Vol. 3 (CC BY)
---

# Spinors and Rotation

**The concrete question:** Why does a spin-1/2 state return to its initial state after a 720° rotation?

This seems impossible. Any physical object brought back to the same orientation should be the same as before. And for most objects, it is. But for a specific class of objects — including electrons, quarks, and anything described by a half-integer quantum number — a single 360° rotation introduces a sign change that cannot be detected locally but matters for how the object interacts with everything around it. A second full rotation cancels the sign change and genuinely restores the original state.

**The belt trick and the plate trick (physical demonstrations):**

Hold one end of a belt fixed. Rotate the other end 360°. The belt is twisted and cannot be untwisted without moving the end or passing the belt through itself. Rotate the same end a full second 360° (720° total). Now the belt *can* be untwisted by looping it around without moving the end. The 720° state is truly equivalent to the original; the 360° state is not.

The same experiment works with a plate balanced on a finger: rotate the plate one full turn and your arm is contorted. Make a second full turn and your arm returns to its natural position. Your arm is the "belt" — a fiber connecting the object to its environment.

**The mathematics — SU(2) and SO(3):**

```
SO(3): the group of all 3D rotations.
       An element of SO(3) is a 3×3 rotation matrix.
       Rotating by angle θ around an axis n̂ is one element.
       A full 360° rotation around any axis = the identity matrix I.
       SO(3) is the natural symmetry group of orientations in 3D space.

SU(2): the group of 2×2 complex unitary matrices with determinant 1.
       An element: U = cos(θ/2)·I − i·sin(θ/2)·(n̂·σ)
       where σ = (σ_x, σ_y, σ_z) are the Pauli matrices.

       A rotation by θ in SU(2) uses θ/2 in the exponent.
       Rotating by 360° (θ = 2π):
         U(2π) = cos(π)·I − i·sin(π)·(n̂·σ) = −I  ≠ +I

       Rotating by 720° (θ = 4π):
         U(4π) = cos(2π)·I − i·sin(2π)·(n̂·σ) = +I  = identity ✓

SU(2) is the double cover of SO(3).
  Every rotation in SO(3) corresponds to exactly TWO elements in SU(2):
  +U and −U represent the same physical rotation but different spinor states.
  The map SU(2) → SO(3) is 2-to-1 and cannot be made 1-to-1 continuously.
```

**What a spinor is:**

A spinor is a mathematical object that transforms under SU(2) rather than SO(3). It picks up a factor of −1 under a 360° rotation. Electrons, protons, and neutrinos are described by spinors; this is why they are called "spin-½ particles." The "½" refers to the fact that the rotation angle appears with a factor of ½ in the transformation law — a 360° physical rotation corresponds to a 180° rotation in spinor space, flipping the sign.

**Sign change and phase:**

For a spin-1/2 representation, a 360° rotation multiplies the state by −1, while a 720° rotation returns it to its initial state. This sign or phase change is the formal result. “Residual torsion” may be used as a teaching metaphor, but it is not geometric torsion in the technical sense and does not describe a generic physical object, person, record, or protocol.

**Fiber bundles (accessible statement):**

A fiber bundle is a space that looks locally like a product of two spaces but is globally twisted. The covering map SU(2) → SO(3) associates two SU(2) elements with each rotation in SO(3). A lifted 360° rotation path ends at the other SU(2) element; a lifted 720° path returns to its start. This is the rotation-covering result, not technical torsion.

**Plain-language explanation:** Imagine two people walking in a circle around you. One of them holds a ribbon connecting them to you. After one full walk around, one of them is back in the same spot — their position in space is the same. But the ribbon tells a different story: it has one full twist in it. A second walk around adds another twist, and now the ribbon can be coiled flat. The ribbon tracks something the position alone cannot.

For spinors, the relevant observable is quantum-mechanical phase. The −1 sign after a 360° rotation can affect interference: neutron interferometry can distinguish a rotated path from an unrotated one.

**Key equations:**
```
Rotation by angle θ around axis n̂, spinor (SU(2)) form:
  U(θ, n̂) = cos(θ/2)·I − i·sin(θ/2)·(n̂·σ)

At θ = 2π (360°):   U = −I        (sign flip)
At θ = 4π (720°):   U = +I        (identity in the spinor representation)

Pauli matrices:
  σ_x = [[0,1],[1,0]]
  σ_y = [[0,−i],[i,0]]
  σ_z = [[1,0],[0,−1]]

Commutation relations (angular momentum algebra):
  [σ_x, σ_y] = 2i·σ_z   (cyclic)
```

**Common misconceptions:** "A 360° rotation always returns a system to its original state." True for classical objects; false for spinors. The difference is experimentally confirmed via neutron interferometry. "Spin is a spinning motion." Spin is a quantum number associated with SU(2) transformation properties, not a literal rotation of a ball. There is no classical picture of a point particle spinning on its axis that reproduces the ½-integer behavior.

**Product comparison — a two-pass review:** The Knowing Field uses a first capture and a later review as an authored workflow. This may be useful for preserving context and recording changes, but it does not implement SU(2) rotation or close spinor phase. Spinor mathematics does not require a person or protocol to use two passes, and it does not make a single-pass record incomplete.
