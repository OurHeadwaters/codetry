# Gate Resilience — Graceful Degradation and Offline Behavior

*Written August 2026. This document makes the case that a consent-gate-first architecture changes what happens when large AI systems are unavailable — not merely by having a backup, but structurally, by separating the layers of a system that are usually treated as a single dependency. The argument is layered: some effects are local and immediate; others apply specifically to contexts where physical action and semantic authority are currently bundled into one cloud-dependent service. Both are named honestly.*

*Companion documents: `docs/the-gate.md` (doctrine), `gate-overview.md` (archive reference, not in public set) (engineering implementation), `docs/gate-compute-efficiency.md` (the separate argument about compute demand when systems are running).*

---

## The Distinct Claim

The compute-efficiency paper (`docs/gate-compute-efficiency.md`) asks: *how does the Gate reduce unnecessary work when AI systems are available?*

This paper asks a different question: *what happens when large AI systems are unavailable?*

These are not the same question. Availability architecture and efficiency architecture both matter, and conflating them produces incomplete answers to both. The resilience argument does not depend on the efficiency argument, and the efficiency argument does not imply the resilience argument. They belong in separate documents.

Named clearly so nothing is obscured: this paper addresses the architectural position of a system when mass-model connectivity is lost. The compute paper addresses the architectural position of a system when mass-model connectivity is present but being misused.

---

## Separation of Physical Autonomy from Semantic Authority

A robot — or any embodied system acting on behalf of a person — typically bundles two distinct kinds of capability into a single operational layer: the physical functions that keep the system operating safely, and the semantic functions that interpret the person's meaning, preferences, and consented instructions.

When a cloud-model connection drops, most current architectures treat this as a single failure. The system either keeps guessing — inventing interpretations without authority — or it stops entirely. Neither outcome is acceptable when the system is providing care, managing a home, or acting in a context where the person has already communicated clear preferences.

The Gate changes the architecture of this failure.

The Gate governs the semantic question: *when may a person's meaning, identity, preferences, or consented instructions be interpreted and used?* It does not govern locomotion, obstacle avoidance, safety stops, routine task execution, local planning, or known operating procedures. Those functions belong to the operational layer that runs the system's physical behavior.

This separation is not a performance detail. It is a structural choice about what an outage means.

A cloud-model outage does not automatically make the system physically useless. It suspends functions that require new personal-context interpretation — new Gate crossings, new decisions that require the person's constituted meaning to be resolved against an authorized use. Physical safety and already-authorized bounded operations can continue. The semantic layer that would require a Gate crossing goes offline alongside the model that was serving it.

This is the correct failure shape. The failure is scoped to the function that actually failed, not broadcast across the whole system.

---

## Fail-Closed Behavior During Outages

When mass models are down, the correct behavior is not a fallback to a smaller local model that guesses what the person probably meant. Guessing is the failure mode the Gate exists to prevent — and it is not less of a failure because it happens during an outage.

The correct behavior is:

- Continue safe, already-authorized local operations
- Stop requesting new personal-context interpretations
- Avoid transmitting raw personal signals to any service as a substitute for authorized interpretation
- Avoid inventing an interpretation locally that would require a Gate crossing to be legitimate
- Enter a simpler or non-binding mode where necessary

The failure mode is not "the system keeps guessing." It is: *no new Gate crossing, no new personal interpretation.*

This is a stronger resilience property than merely having a backup model. A backup model that receives the same thin, un-gated personal signal and produces the same speculative interpretation has not improved the resilience — it has moved the same unauthorized inference to a different server. The Gate's fail-closed behavior ensures the interpretation layer fails closed, not sideways.

Named clearly: fail-closed behavior during an outage means the system does less, not differently. The reduction in capability is honest — it corresponds exactly to the capability that was actually unavailable.

---

## Cloud Models as Optional Enhancement, Not Single Point of Failure

The architectural consequence of the separation above is a three-layer structure:

**Layer 1: Local safety and operational layer.** Must remain functional independently. Does not require cloud connectivity. Covers physical function, safety behavior, and already-known operating procedures that do not require new personal-context resolution.

**Layer 2: Consent and Gate layer.** Can run locally or through a small, resilient service. Governs whether any personal-context interpretation is permitted, for what purpose, within what scope, and with what expiry. This layer's local availability determines whether bounded cached operations can continue during an outage.

**Layer 3: Mass-model layer.** Provides optional advanced interpretation and reasoning. Enhances quality when available. Not load-bearing for the lower two layers.

This structure prevents the largest model provider from becoming the system's single point of semantic failure. The system can lose cloud intelligence without losing all bounded function and without violating the person's consent boundary.

This is not a novel pattern — any well-designed infrastructure separates its load-bearing components from its enhancement components. What is novel is applying this structure explicitly to the consent layer: treating the Gate as a component that belongs in Layer 2 rather than as a middleware function that depends on Layer 3 being available.

The practical consequence: a Gate-first system can degrade gracefully through named availability states rather than oscillating between "fully functional" and "complete failure."

---

## Last-Known-Good Behavior Requires an Authorization Lease

The phrase "last-known-good" is a useful shorthand for the behavior a system should fall back to when connectivity is lost. But it needs a precise qualification, because an imprecise version of the claim is dangerous.

A system should not be allowed to continue using an old instruction indefinitely just because it was once authorized. Authorization is not a permanent state. It was granted in a specific context, for a specific purpose, with implicit or explicit assumptions about the time window in which the instruction remained valid.

A robust implementation requires:

- An expiry or validity window — the authorization lease — after which the instruction is treated as expired, not extended
- A scope tied to the specific task and context in which the authorization was granted
- Replay protection — the same authorized instruction cannot be replayed into a new context
- Revocation checks as soon as connectivity returns, before any new authorized crossings are allowed
- A safe default once the authorization lease expires, which is fail-closed behavior, not "continue until revoked"

The stronger claim is not "the system keeps following old instructions." It is: *the system may continue a bounded, previously authorized operation while the authorization lease remains valid; once the lease expires, it fails closed.*

This framing matters for any deployment context where a person's circumstances could change during an outage — a caregiving context where a health situation evolves, a home context where a person's preferences shift, any context where "last known good" from six hours ago might be actively wrong now. The lease is what prevents the last-known-good state from becoming a stale-and-continuing-to-act state.

The lease design — its duration, revocation trigger, renewal mechanism — is a design choice that depends on deployment context. This document does not specify it. It names the requirement: some form of authorization lease is necessary, and its absence makes the last-known-good claim unsafe.

---

## Local Gate Caching and the Revocation Tradeoff

Caching the Gate's authorization state at the edge improves availability during outages. It also introduces a real systems tradeoff: how quickly can revocation propagate to a cached state?

This tradeoff is not a performance optimization. It is a formal question about the system's behavior matrix during degraded operation. Four modes need explicit design:

**Online and current.** The Gate layer has live connectivity. New crossings are permitted. Revocation checks happen in real time. This is the nominal operating mode.

**Offline but authorization lease valid.** The Gate layer is operating from a locally cached state. Connectivity to the central consent service is unavailable. The authorization lease has not expired. Only bounded operations already covered by the cached authorization are permitted. No new crossings. Revocation that occurred during the offline period is not yet known — this is the gap the lease existence bounds.

**Offline and lease expired.** The Gate layer is operating from a locally cached state. The authorization lease has expired. No operations requiring personal-context interpretation are permitted. Safe local behavior only. The system is functionally equivalent to a system that has never been authorized, except that it retains its physical operational capability.

**Revoked or integrity uncertain.** The system has information that a revocation may have occurred, or the integrity of the cached state cannot be confirmed. No personal-context operations at all. The system waits for live connectivity before resuming any authorized behavior.

This four-mode behavior matrix is the design target for any Gate-layer deployment that includes local caching. The modes are not automatic — they require explicit implementation of lease tracking, revocation state management, and integrity checking. Naming them here establishes the requirement without specifying the mechanism.

The honest limit: a locally cached Gate state cannot propagate a revocation that occurred while the cache was valid. That is a fundamental tradeoff of offline caching, not a failure of the Gate design. The response to this limit is the lease, not the elimination of caching — caching is what makes offline operation possible. The lease is what bounds the revocation gap.

---

## Caregiving Contexts — Deeper Separability

The caregiving deployment context extends the resilience argument beyond outage management. It names a deeper version of the same principle: physical function, semantic authority, data custody, and consent validity are separable, and each can be independently fail-closed.

In this context, the separability operates across more layers than a typical outage scenario requires:

- Sensor and environmental data is processed locally before any external transmission — the outgoing signal is processed output, not a raw behavioral stream
- Records are routed to a person-controlled destination before any platform accumulation — the platform does not build a decryptable behavioral profile as a side effect of normal operation
- When a person cannot hold direct custody of their own data, a delegated custody structure handles that on their behalf under the same authorization model
- Outputs are scoped to the context in which they were authorized — an output generated under one session's authorization does not carry authority into a different context
- Integrity signals tied to the session can mark outputs generated after a contextual shift, making the boundary visible without requiring central audit
- The system's access to personal context can be terminated when authorization ends, without requiring a subsequent administrative action to take effect

This means the architecture is not merely "a system that still works when the cloud is down." It is closer to: *a system whose physical function, semantic authority, data custody, and consent validity are separable and independently fail-closed.*

Each layer can lose its connectivity or authorization without collapsing the others. The failure is scoped. The person's data does not escape into a platform because the system failed to reach its authorization service. The system does not continue interpreting personal context because the authorization has not formally ended. The physical system continues operating safely because its operational layer was never dependent on the semantic layer to begin with.

This is a larger position than outage resilience. It is a structural claim about what separability means for a system that operates in intimate, high-stakes contexts.

---

## Honest Caveats

This document makes a structural argument, not an implementation specification. The four-mode behavior matrix and the authorization lease are requirements, not designs. Any deployment that claims these properties needs to implement them explicitly — they do not fall out of the Gate architecture automatically.

**The lease duration is context-dependent.** A caregiving deployment and a home-automation deployment may require very different lease windows. The principle — that a lease exists and expires — is universal; the parameters are not. This document does not specify them.

**Local caching introduces a revocation gap that cannot be eliminated.** Any system that caches Gate state offline accepts a window during which a revocation that occurred centrally is not yet locally known. The lease bounds this gap but does not close it. Any deployment that requires zero revocation gap cannot use offline caching and must accept that outages suspend all personal-context operations immediately.

**The four-mode matrix requires deliberate implementation.** Naming the modes is not the same as building the state machine. A system that does not implement explicit lease tracking and mode transitions may behave correctly in the nominal case and incorrectly during degraded operation — which is precisely when the behavior matrix matters most.

**No measured numbers.** The resilience properties described here are structural. Measuring their real-world behavior — how quickly revocation propagates in practice, what the actual authorization lease duration should be in a given context, how local caching affects availability in tested failure scenarios — requires instrumentation on a working implementation. This document does not have those measurements. It describes the structure that would produce the properties if implemented correctly.

---

## The Combined Thesis

The compute-efficiency paper argues that the Gate can reduce waste when systems are running. This paper argues that the Gate can reduce dependence on centralized systems when they are not.

Together, they support this broader claim:

> A Gate-aware system does not need to choose between centralized intelligence and total loss of function. It can retain bounded local capability, suspend only the interpretation layer that is unavailable or unauthorized, and prevent the outage from becoming either a privacy breach or an unsafe guess.

Read `docs/gate-compute-efficiency.md` for the argument about compute and energy demand when systems are available. This document and that one are the two legs of the same architectural position.

---

*See also: `gate-overview.md` (archive reference, not in public set) for the engineering implementation of the Gate; `docs/the-gate.md` for the canonical Gate doctrine; `docs/gate-compute-efficiency.md` for the complementary argument about compute efficiency under normal operating conditions; `care-gate-architecture.md` (archive reference, not in public set) for the authorization model — revocable clinician keys, coherence gating, and the access-authority angle on the same caregiving deployment context.*
