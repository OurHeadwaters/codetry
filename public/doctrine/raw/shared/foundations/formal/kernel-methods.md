---
tier: formal
source: CK-12 / OpenStax University Physics Vol. 3 (CC BY)
---

# Kernel Methods and the Neural Tangent Kernel

**The core idea:** A kernel function is a similarity measure between two inputs that can be computed without ever explicitly constructing the feature representation those inputs live in. This "kernel trick" allows linear methods — which are fast, well-understood, and theoretically clean — to operate in very high-dimensional or even infinite-dimensional feature spaces at the cost of computing pairwise similarities only. The Neural Tangent Kernel (NTK) result shows that, in the infinite-width limit, training a neural network is equivalent to kernel regression with a fixed kernel.

**What a kernel function is:**

```
A kernel function κ: ℝᵈ × ℝᵈ → ℝ assigns a scalar similarity to every pair of inputs.

Key requirement (Mercer's condition):
  κ is a valid kernel if and only if it corresponds to an inner product in some
  feature space F:
    κ(u, v) = ⟨φ(u), φ(v)⟩_F
  where φ: ℝᵈ → F is a feature map (possibly to an infinite-dimensional space).

Examples:
  Linear kernel:          κ(u, v) = u·v
  Polynomial kernel:      κ(u, v) = (u·v + c)^p
  Radial basis function:  κ(u, v) = exp(−‖u−v‖²/2σ²)
  (RBF kernel corresponds to an infinite-dimensional feature space)

The kernel trick: instead of computing φ(u) and φ(v) (possibly infinite vectors)
  and then taking their dot product, compute κ(u, v) directly.
  For RBF, this replaces an infinite dot product with one exponential evaluation.
```

**Kernel regression:**

```
Given training data: {(x₁, y₁), …, (x_n, y_n)}

Kernel regression prediction at new input x*:
  f(x*) = Σᵢ αᵢ · κ(xᵢ, x*)

  where the weights α = (K + λI)⁻¹ y
  K is the n×n kernel (Gram) matrix: K_{ij} = κ(xᵢ, xⱼ)
  λ is a regularisation parameter

Properties:
  - Prediction is a weighted sum of similarities to training points.
  - A new input that is similar (high κ) to a training point with label y
    will be predicted close to y.
  - The kernel fully determines what "similar" means.
  - Kernel regression is an exact linear method in feature space F.
```

**The Neural Tangent Kernel (NTK):**

```
Setup: a neural network f(x; θ) with parameters θ ∈ ℝ^P, trained by
  gradient descent on a squared-error loss L = ½ Σᵢ (f(xᵢ; θ) − yᵢ)².

NTK matrix (evaluated at training points):
  Θ_{ij}(θ) = ⟨∇_θ f(xᵢ; θ), ∇_θ f(xⱼ; θ)⟩   (dot product of gradient vectors)

Gradient flow training dynamics:
  df/dt = −Θ(θ(t)) · (f − y)

Key result (Jacot, Gabriel, Hongler 2018):
  In the limit of infinite network width, as width → ∞:
    Θ(θ(t)) → Θ∞  (a constant matrix independent of t and of θ initialization)

  This means the training dynamics become:
    df/dt = −Θ∞ · (f − y)

  which is a linear ODE with solution:
    f(t) = y + (f(0) − y) · e^{−Θ∞ t}

  The network's predictions converge exponentially to the kernel regression
  solution with kernel Θ∞.  At infinite width, training a neural network
  IS kernel regression.
```

**Why this matters:**

The NTK result has two important consequences:

1. **Training dynamics as a differential equation in function space.** The gradient-flow view (see `formal:gradient-flow`) holds exactly when the NTK is constant. For very wide networks, the ODE governing learning is linear and explicitly solvable. "Learning" has a closed-form description.

2. **The kernel determines what the network learns.** The NTK Θ∞ depends only on the network architecture (depth, activation function, width ratios), not on the data or training run. This means two networks with the same architecture, trained on the same data with different random initializations, converge to the same function — the kernel regression interpolant under Θ∞.

**Plain-language explanation:** A kernel function answers the question "how alike are these two things?" in a way that is consistent with some geometry. If you can measure all pairwise similarities among your training data, you can make predictions at new points by asking "how similar is this new point to each training example?" — and weighting the known labels accordingly.

Neural networks implicitly do something similar. Each layer applies a transformation, and the final prediction depends on how the input relates to the training examples — but the notion of "relates to" is complicated and changes during training. The NTK result says: for a very wide network, this notion of "relates to" stabilizes immediately at the start of training and never changes. The network is, in this limit, doing nothing more than a specific (architecturally determined) weighted similarity computation — kernel regression.

**Connection to the Compass keyword scorer:**

The Compass keyword scorer retrieves entries by computing term-overlap scores between the question and each corpus entry. This is a primitive kernel method: the kernel is bag-of-words overlap (a specific inner product in term-frequency space), and the retrieval is the linear combination of entries weighted by their similarity to the question. The NTK generalizes this: a trained neural network, in the wide limit, is doing the same operation but with a richer, architecturally-determined kernel.

**Common misconceptions:** "Kernel methods are outdated because neural networks are better." For finite-width networks in practice, NTK predictions can be less accurate than full neural network training. The NTK is a theoretical limit that illuminates why gradient-based training works, not a replacement for it. "The kernel trick avoids all computation." Computing the n×n Gram matrix costs O(n²) and inverting it costs O(n³) — for large datasets this is expensive. The advantage is theoretical clarity, not always computational efficiency.

**Conservation/invariant note:** In the NTK infinite-width regime, the kernel matrix Θ∞ is an invariant of the architecture: it does not change during training and does not depend on the random initialization. This is a structural stability result — the learning geometry is fixed by the architecture choices alone.
