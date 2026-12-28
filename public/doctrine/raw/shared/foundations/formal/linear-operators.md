---
tier: formal
source: CK-12 / OpenStax Linear Algebra (CC BY)
---

# Linear Operators and Kernel Feature Maps

**The core idea:** A linear operator is a map between vector spaces that respects addition and scaling. Linear maps are predictable, composable, and analyzable — their behavior is completely determined by their action on a basis, and their long-run behavior is revealed by eigenvalue decomposition. Many apparently complex, nonlinear systems become locally linear near a fixed point, allowing the full toolkit of linear analysis to be applied to what looked like an intractable problem.

---

## Linear Maps on Vector Spaces

**Definition:**

```
A map T: V → V (or T: V → W) is linear if:
  T(u + v)   = T(u) + T(v)     (additivity)
  T(α·v)     = α·T(v)          (homogeneity / scaling)
  for all vectors u, v and scalars α.

Equivalently: T(αu + βv) = αT(u) + βT(v)  for all α, β, u, v.

Examples of linear maps:
  Rotation by angle θ in 2D:    R_θ = [[cosθ, −sinθ], [sinθ, cosθ]]
  Projection onto a subspace
  Differentiation: T(f) = f′     (linear on differentiable functions)
  Integration: T(f) = ∫₀ˣ f(t) dt  (linear on integrable functions)

Non-example: T(x) = x² is NOT linear  (T(x+y) = (x+y)² ≠ x² + y²)
```

**Matrix representation:**

```
Every linear map T: ℝⁿ → ℝᵐ is represented by an m×n matrix A:
  T(x) = A·x

The columns of A are the images of the standard basis vectors:
  A = [T(e₁) | T(e₂) | … | T(eₙ)]

Composition of linear maps = matrix multiplication:
  (T₂ ∘ T₁)(x) = A₂·(A₁·x) = (A₂·A₁)·x
```

**Eigenvalues and eigenvectors:**

```
A vector v ≠ 0 is an eigenvector of T with eigenvalue λ if:
  T(v) = λ·v

Eigenvectors are the "special directions" that T only scales, not rotates.
The eigenvalue λ tells you how much stretching (|λ| > 1), compression (|λ| < 1),
  or reflection (λ < 0) occurs in that direction.

Why eigenvalues matter:
  — Long-run behavior of T^n (repeated application) is determined by the
    eigenvalue with largest |λ| (spectral radius).
  — Stability of a fixed point x* = T(x*) is determined by the eigenvalues
    of the Jacobian (linearization) at x*:
      all |λ| < 1 → x* is a stable attractor
      any  |λ| > 1 → x* is unstable
```

---

## Local Linearization of Nonlinear Systems

**The Jacobian:**

```
For a nonlinear map F: ℝⁿ → ℝⁿ, the Jacobian at point x* is:
  J(x*) = [∂Fᵢ/∂xⱼ evaluated at x*]   (the n×n matrix of partial derivatives)

Near x*:
  F(x* + δ) ≈ F(x*) + J(x*)·δ  for small perturbations δ

If x* is a fixed point (F(x*) = x*), then the behavior of the system
  near x* is governed entirely by J(x*) — the linearized system.

This is Hartman-Grobman: for hyperbolic fixed points (no eigenvalue on the
unit circle), the nonlinear system is topologically equivalent to its
linearization near x*.
```

**Why this matters:** "Linear" means predictable, composable, and analyzable. A single matrix multiply produces the entire next state from the current state. Repeated application is matrix exponentiation. Stability is determined by eigenvalues. These tools are powerful enough that physicists, engineers, and machine-learning researchers constantly seek linear approximations of nonlinear systems — not because the nonlinearity is unimportant, but because linear analysis gives exact answers about local behavior.

---

## Kernel Feature Maps

**From kernels to explicit feature maps:**

```
A kernel function κ(u, v) = ⟨φ(u), φ(v)⟩ factors through a feature map φ.
For many kernels, φ maps into a very high-dimensional (possibly infinite) space.

Random Fourier Features (Rahimi and Recht, 2007) give approximate feature maps
for translation-invariant kernels κ(u, v) = k(u − v):

  φ(x) = √(2/m) · [cos(ω₁·x + b₁), cos(ω₂·x + b₂), …, cos(ωₘ·x + bₘ)]

  where ωᵢ are sampled from the Fourier transform of k, and bᵢ ~ Uniform[0, 2π].

Then:  φ(u)·φ(v) ≈ κ(u, v)   (approximation improves as m increases)

This converts a kernel computation into a dot product in ℝᵐ:
  — Prediction is now a linear function of φ(x): f(x) = w·φ(x)
  — The nonlinear geometry of the original kernel is encoded in the feature map
  — Once φ is fixed, all subsequent operations are linear algebra
```

**The linearized Transformer block:**

```
Standard (softmax) self-attention:
  Y = softmax(QKᵀ/√d)·V    where Q = X·W_Q, K = X·W_K, V = X·W_V

  — Requires O(L²·d) computation (L = sequence length, d = dimension)
  — For each query, softmax computes similarity to all L keys → dense matrix

Linear attention (kernel approximation):
  Replace softmax(qᵢ·kⱼᵀ) ≈ φ(qᵢ)·φ(kⱼ)

  Then:  Yᵢ = Σⱼ φ(qᵢ)·φ(kⱼ) · vⱼ
             = φ(qᵢ) · (Σⱼ φ(kⱼ)⊗vⱼ)

  The sum Σⱼ φ(kⱼ)⊗vⱼ can be computed ONCE for the whole sequence.
  Each query then uses one matrix multiply → O(L·d²) instead of O(L²·d).
  Computation is now linear in sequence length L.

For a fixed input X, the whole attention block becomes:
  Y = T(X) · X    where T(X) is a matrix that depends on X only once.

This is the linearized-block view: for any fixed input, the Transformer
is a linear operator acting on the sequence of token vectors.
```

**Plain-language explanation:** A linear operator is the simplest kind of structured transformation: everything scales proportionally, and the whole transformation is captured in a single matrix. Real systems — brains, communities, neural networks — are not globally linear, but they are locally linear near any steady state. And by using feature maps (clever re-representations of the inputs), you can make globally nonlinear similarity computations equivalent to linear dot products in a higher-dimensional space.

The practical payoff: once a system is described as a linear operator, its stability, its long-run behavior, and its sensitivity to perturbations can all be read from its eigenvalues. A community update rule that can be written as x(t+1) = A·x(t) for a fixed matrix A is completely analyzable: stable if all eigenvalues of A are inside the unit disk, unstable if any exceed it, and its response to any input is the sum of its responses in each eigendirection.

**The RealityCore update as a linear operator:**

```
RealityCore discrete update (when λ and α are fixed, no stochastic term):
  x(t+1) = x(t) + Δ(t) − λ·x(t) + α·(R − x(t))
          = (1 − λ − α)·x(t) + α·R + Δ(t)

In matrix notation for a scalar state:
  x(t+1) = A·x(t) + b + Δ(t)
  A = (1 − λ − α)   (the effective state-update coefficient)
  b = α·R           (the constant restore-pull term)

For the system to be stable (fixed point at R is attracting):
  |A| = |1 − λ − α| < 1
  i.e., λ + α > 0   (satisfied whenever there is any leakage or any restore pull)

For a vector state (multiple interacting dimensions), A becomes a matrix
  and the same eigenvalue condition applies: all eigenvalues of A inside the unit disk.
```

**Common misconceptions:** "Linear means simple or trivial." A linear system in ℝ¹⁰⁰⁰ has 1000² potential interactions captured in its matrix. "Linear" is a structural statement about how components combine, not about how complex the behavior can be. "Nonlinear systems can't be analyzed with linear tools." Local linearization (the Jacobian) makes exact local predictions for any smooth nonlinear system. The linearization only breaks down when the perturbation leaves the neighborhood of the fixed point.

**Conservation/invariant note:** Linear maps preserve linear structure: if x and y are both solutions to a homogeneous linear system, so is αx + βy. This superposition principle is the deepest invariant of linear systems. In the context of the RealityCore update, it means that two independent displacement events (two different Δ(t) inputs) can be analyzed separately and their effects added — a property that fails as soon as the operator becomes nonlinear.
