# Formal Model: Deriving Candidate Boundaries from Relations

**Version 1.0.0 · 2026-12-07**

## 1. Start without an organization

Let

\[
R=\{r_1,\ldots,r_n\}
\]

be elementary relational variables. Each variable has a state space \(X_i\), and a configuration is

\[
x=(x_1,\ldots,x_n)\in X=\prod_{i=1}^{n}X_i.
\]

Let the generative operator be

\[
F:X\rightarrow X,\qquad x_{t+1}=F(x_t),
\]

with coordinate functions \(F_j:X\rightarrow X_j\). This description does not assume that \(R\) is one organization, several organizations, or a complete description of a system.

## 2. Intervention-based generative dependence

For distinct coordinates \(i\) and \(j\), define a directed edge \(r_i\to r_j\) when there is at least one admissible configuration of all other coordinates and two allowed values \(a,a'\in X_i\) such that changing only coordinate \(i\) changes the generated next value of coordinate \(j\):

\[
\exists x_{-i},a,a'\quad
F_j(x_{-i},a)\ne F_j(x_{-i},a').
\]

Here \(x_{-i}\) denotes every coordinate except \(i\). This is a model-relative intervention test: it asks about the operator across its admissible domain, not just correlations in an observed trajectory. The edge means possible influence in this specified model; it does not, by itself, prove that the relation is constitutive or that the intervention is physically realizable.

The complete directed dependency graph is \(\mathcal G_F=(R,E)\), where \((r_i,r_j)\in E\) exactly when this condition holds. For partitioning, ignore edge direction and consider the connected components of the resulting undirected graph.

## 3. Conditional factorization result

Assume:

1. \(R\) is finite.
2. The full state space is the Cartesian product \(X=\prod_i X_i\).
3. Coordinates are independently variable: every combination in that product is admissible for the dependence test, with no hidden constraints that remove combinations.
4. \(F\) is a deterministic, total operator on that state space.

Then the connected components \(C_1,\ldots,C_m\) of the undirected dependency graph form the unique finest partition for which the operator factorizes:

\[
F(x)=\big(F_{C_1}(x_{C_1}),\ldots,F_{C_m}(x_{C_m})\big).
\]

Equivalently, for each component \(C_k\), the next-state coordinates in \(C_k\) depend only on the current coordinates in \(C_k\). A partition into larger unions of components also factorizes, so the graph components give the finest such partition.

**Reason:** if there were a dependence from a coordinate outside \(C_k\) into any output coordinate in \(C_k\), that cross-component edge would connect the components. Its absence means each output coordinate is invariant to changes in coordinates outside its component. It can therefore be written as a function only of its component's coordinates. Conversely, a factorization by components rules out every cross-component dependency edge.

This establishes generative independence **within the specified mathematical model**. It does not establish organizational independence in nature.

## 4. Limits on the inference

### Constitutive versus contextual dependence is unresolved

Let \(G_{\mathrm{total}}=G_{\mathrm{constitutive}}\cup G_{\mathrm{contextual}}\). The intervention test can identify possible modeled influence, but it does not identify which edges participate in generating or maintaining an organization. Two organizations can communicate, exchange resources, or share an environment while remaining distinct. Including every causal interaction can join an arbitrarily large connected world.

The missing step is an independently justified way to distinguish constitutive from contextual dependence without first presupposing the organizational boundary being sought. **Irreducible constitutive closure is therefore a provisional proposal, not a solved definition or a complete individuation criterion.**

### The result is sensitive to variable choice

Changing the elementary variables, their granularity, or the operator can change the graph and its components. Coarse-graining may hide dependencies; splitting a variable may expose or introduce them. A reported factorization must therefore publish its variable definitions, state space, operator, intervention set, and sensitivity checks.

### Constrained state spaces require different care

If the true admissible states are a strict subset of the Cartesian product, a coordinate change may be impossible, or dependencies may be hidden by constraints. A factorization inferred from an unconstrained Cartesian abstraction may then be misleading. The admissible domain and feasible interventions must be stated explicitly; the result above does not automatically extend to constrained domains.

### Observed trajectories are not the full operator

An edge may be possible in the generative operator but never exercised in a finite observed trajectory. Conversely, apparent trajectory dependence may be due to an omitted common cause or changing environment. Inferring the operator requires evidence beyond observing co-variation.

## 5. Modal accessibility and actualization

Let \(U\) be a specified class of interventions, \(e\) an environment, and \(H\) a time horizon. Define the accessible set from initial configuration \(x_0\) as

\[
\mathcal A(x_0\mid U,e,H)=
\{x_t:\ x_0\text{ can reach }x_t\text{ by time }H
\text{ under interventions in }U\text{ and environment }e\}.
\]

Accessibility is relative to the chosen \(U,e,H\); it is not an unqualified list of all conceivable forms. A transition can be in the accessible set without having occurred. **Actualization** is a trajectory realizing such a transition while the generative organization is held fixed for the comparison.

An **organization-changing intervention** changes \(F\), the admissible state space, or a constitutive constraint. It may thereby expand or contract the accessible set. Do not describe this as merely actualizing a previously accessible relation unless the prior model already included that intervention and route.

Observed morphology is an embodiment map \(B\) from underlying configurations or processes to observable forms. \(B\) may be many-to-one or one-to-many, and observations can be incomplete. A change in \(B(x)\) alone does not settle whether the generating organization persisted.

## 6. Medium traces and causal persistence

Let \(z_t\) be a trace in a specified medium. A trace is not established as causally persistent merely because it remains observable. A test should distinguish at least:

- **Production:** a specified process or intervention changes the probability or state of trace formation.
- **Persistence:** the trace remains identifiable over a preregistered interval after the producing event has ended.
- **Causal consequence:** changing, removing, or interrupting the trace changes a later system outcome, relative to suitable controls.
- **Alternatives:** passive material residue, an external recorder, common environmental causes, and measurement carryover are considered separately.

Persistence of a trace is not, by itself, persistence of the organization that produced it. Nor does a persistent medium record prove organizational identity.

## 7. Three separate individuation events

For study design, keep the following candidate events operationally separate:

1. **Generative-organization event:** a candidate dependency structure or internally maintained generative process becomes detectable under a stated model and perturbation regime.
2. **Morphological event:** a new or changed embodiment becomes observable under a stated measurement scheme.
3. **Medium-trace event:** a trace is formed and later exhibits the defined persistence and causal consequence in its medium.

Each needs its own operational definition, measurement window, uncertainty, and alternative explanations. Record timestamps and intervals independently. Do not assume that organization precedes morphology, that morphology precedes a trace, or that the three events coincide.

## 8. Status of the proposal

The factorization theorem above is conditional mathematics. The proposed bridge from model-relative dependence to constitutive organizational closure remains open. Identity-through-transformation, modal accessibility, morphological embodiment, and medium-trace persistence are research questions in this packet—not established conclusions.
