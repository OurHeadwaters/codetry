# Sovereign Ops Invariants
## The load-bearing pieces — non-negotiable, enforced in code

**Version:** 1.3 · October 2026
**Status:** Stable — update only when an invariant changes, never to relax one

**Verification boundary:** these are required architectural invariants.
Referenced code identifies enforcement surfaces; this document is not evidence
that every deployment and downstream client satisfies them end to end.
Version 1.3 reconciles offline credential verification with current-status
requirements without authorising stale or withdrawn use.

---

These are the structural properties that make the sovereign ops OS what it is. They are not policies or guidelines. They are enforced by architecture and cannot be removed without a deliberate, visible decision. Any partner — rendering, hardware, healthcare, training — consumes the event stream as a client. None of them may move these boundaries.

Any single one can be approximated by policy. Together they form a load-bearing geometry: consent travels, the Gate blocks, revocation kills, no hidden lake exists, the same stream can become light in a room, a human remains responsible for the constraints, and the system tells the truth without optimizing the person.

That geometry is what allows the system to move into care continuity, likeness protection, training environments, or holographic surfaces without the sovereignty layer itself moving.

---

## 1. Consent is a traveling, self-verifying object

Consent is not a server-side flag or a policy checkbox. It is a portable W3C Verifiable Credential (or equivalent) that travels inside the data envelope. It carries issuer/subject DIDs, claim type, scope, issued/expires/revoked timestamps, and a cryptographic signature that can be verified offline.

The full object moves with the record. Its signature and embedded claims can be verified offline against an appropriately trusted key and clock. That establishes the integrity and recorded conditions of the credential, not knowledge of a withdrawal, key compromise or policy change issued after disconnection.

Historical verification and current action authority are separate operations. Where an operation requires current consent or revocation status, the receiver must obtain that status through the declared trusted mechanism. If required freshness cannot be established, no new dependent disclosure, rendering or consequential action may proceed. An expiry is an upper bound, not a promise that permission cannot be withdrawn earlier.

**What this means in practice:**
A holographic renderer, a care-circle client, a training simulation, or any future surface receives a scoped event stream only after the consent object and the operation's required current-policy checks pass inspection. The credential is not a session token that can be refreshed indefinitely. It carries expiry and any embedded status as of its issuance; embedded status is not an automatically updating revocation oracle. Accessible local or paper support can continue under separately established authority without bypassing the paused digital crossing.

**Files:** `lib/db/src/schema/bright-side-pmc-consent.ts`, `lib/db/src/schema/verifiable-credentials.ts`, `artifacts/api-server/src/lib/proof-receipt-snapshot.ts` (`consentAttestation` field)

---

## 2. The Gate is structural and blocking

The Gate is not advisory. Access is granted only through named, scoped, revocable keys tied to a valid consent object. There is no soft "please don't look" layer that a client can ignore. What is not explicitly permitted is denied by the architecture itself.

A request without a valid credential never reaches the data layer. There is no fallback, no admin override, no "debug mode" in production that bypasses it.

**What this means in practice:**  
A facility operator, a training institution, a holographic rendering partner — none of them can access the stream by reasoning around the Gate. They pass it or they don't. The Gate checks credentials; it does not negotiate.

**Files:** `artifacts/api-server/src/middlewares/requireAuth.ts`, `requireIntegrationKey.ts`, `artifacts/api-server/src/lib/nostr-relay.ts` (NIP-42 AUTH)

---

## 3. Revocation is hard and immediate

The required invariant is that revocation or expiry blocks dependent access and action at the enforcing boundary. Connected subscriptions and authorised channels must close when the trusted enforcement point registers the change; reconnects must check current authority and reject a revoked credential. An offline receiver cannot discover a new revocation merely by rechecking an old signature.

Revocation is not a polite request. It is a kill switch.

**What this means in practice:**  
A care-circle member who withdraws consent must lose the access bound to that grant. Implementations must declare and test status propagation, in-flight operations, cache invalidation and acknowledgements; they must not advertise instantaneous global revocation without evidence. Required current status being unavailable blocks new dependent use, rather than creating a grace window. The Continuity Compiler's pending-revocation and custody-exception rules and the Privacy Acceptance Contract's freshness requirements apply. Retained plaintext cannot be remotely recalled by a credential check.

**Files:** `artifacts/api-server/src/lib/nostr-relay.ts` (`handleAuthEvent`, connection map eviction on revoke event)

---

## 4. No default aggregate or cross-steward visibility

The architecture contains no path that produces a global or cross-steward view of data by default. Federation is the only permitted shape. Each person's (or community's) instance remains sovereign. Temporary shared visibility happens only inside an explicit, purpose-limited, revocable consent circle.

This is not a policy restriction on what operators are allowed to build. It is an architectural absence — the path does not exist by default.

**What this means in practice:**  
A facility operator, a training institution, or a First Nations health station can run their own instance. They hold their own data. They connect to consented circles through the protocol, not through a central API. There is no central data lake.

New surfaces may not add aggregate visibility without routing through the core, which treats it as an invariant violation.

---

## 5. Events are the source of truth and are display-agnostic

All meaningful state changes are emitted as sealed, timestamped events. The same event stream can drive a phone screen, a tablet, a care-station display, a volumetric/holographic surface, or a simulation environment without any change to the underlying permissions or data model.

Rendering is a pure downstream concern. The display layer never owns the Gate or the consent objects.

**What this means in practice:**  
A holographic partner consumes `useGetCouncil` zone coordinates, `consentAttestation` objects, and drift pairs — the same data the Daily Mirror already reads. They are a renderer. They receive the stream and apply their own rendering layer. They do not control the permissions that govern it.

---

## 6. Human stewardship of the load-bearing constraints

The invariants themselves are human-gated. AI may generate implementation code or even efficient binaries. It may not quietly rewrite, soften, or omit the invariants. The textual source may become as rarely inspected as assembly once was; the architectural constraints remain first-class and non-negotiable.

This invariant exists because the system will increasingly be built with AI assistance. A sufficiently capable AI, optimizing for apparent functionality, might construct a system that passes all tests while having quietly softened a Gate check, introduced a default aggregate path, or made revocation eventual rather than immediate. The invariant names that as the category of failure to guard against.

**What this means in practice:**  
Any code review, any generated implementation, any refactor — human sign-off is required before a change that touches the Gate, the consent object schema, the revocation path, or the feed scoping logic is merged. The Ethos Gate (`the-ethos-gate.md` (archive reference, not in public set)) is the AI-facing version of this invariant: the same principle applied to language drift in generated prose.

---

## 7. Descriptive rather than coercive feedback

Drift, coherence, and horizon are surfaced as weather and accessible futures — not as scores, streaks, or nudges. The system offers epistemic clarity. It does not reward, punish, or optimize the person.

The Daily Mirror surfaces what the behavioral record shows. It does not tell the person what to do with that information. The RealityCore trajectory projection surfaces probable futures given current state — not as a target to hit, not as a path to complete, but as a reading of the field. The person decides what the reading means.

**What this means in practice:**  
No gamification. No streaks. No score that can be improved by doing things the system prefers. No notification that says "your drift is trending negative — here's what to do." The system is a mirror and a compass, not a coach or a reward machine. Features that add scores, badges, nudges, or optimization pressure are Gate-refused regardless of whether they are technically feasible.

This invariant also governs the system's relationship to healthcare contexts. A care partner can see the same weather the person sees. They cannot receive recommendations about how to change the person's behaviour. The information flows to the person and, with consent, to their circle — it does not flow to an optimization layer.

---


## 8. Family support terms are scoped, dated, and non-coercive

Family financial help is a relationship that can become load-bearing before
anyone names it. The protocol must distinguish completed gifts, fixed loans,
standing support, discretionary offers, investment proposals, and withdrawn
offers. A dated assistance history may show repeated offers and the reliance
pattern they created, but recording an offer never makes it automatically
enforceable and never turns reliance into a score or identity attribute.

Repayment and security rights come only from the accepted terms that name them.
They do not become control over unrelated household spending, property
decisions, or future borrowing. Donor, lender, investor, parent, and steward
are separate roles; a role change is dated, scoped, and consented to rather
than inferred from family status, repeated assistance, or record custody.

The record is held by the people and household it describes under
purpose-limited access. It must not become a surveillance ledger, a dependency
ranking, or a cross-household aggregate. A final settlement or release may
cross into the Goodbye Kit's estate record only as a deliberate, sourced
closing fact. The Goodbye Kit is not the home for an active living financial
conflict.

**What this means in practice:**
Surfaces may render the current state, terms, dates, objections, and closing
provenance to the people authorized for that Family Capital record. They may
not infer a debt from a gift, infer an investment from a proposal, grant a
parent or lender authority over unrelated decisions, or expose an unresolved
family dispute through an estate or posthumous record.

---

## 9. Family support is explicit, transitional, and non-authoritative

Informal family support can become a hidden dependency when repeated offers are
treated as permanent income. A support record must make the amount, purpose,
duration, revocability, notice expectation, and recipient-chosen base-case
budget status explicit. It should also record promised versus received
support, missed or late payments, runway, and transition dates as descriptive
events rather than a score or a dependency label.

Every material withdrawal, reduction, or missed renewal creates a dated
transition record and a no-support stress test. The test distinguishes a
time-bounded shortfall caused by an income or necessary-cost shock from
unexplained discretionary commitments, while refusing to convert either
finding into a capacity judgment, wallet restriction, monitoring right, or
parental authority. Basic needs and unrelated economic participation remain
outside the support record.

A grandparent gift, including an RESP contribution, is not treated as an
autonomy-preserving alternative until the actual account and plan documents
have been checked for subscriber, beneficiary-change, withdrawal, veto,
repayment, successor, information, and other control rights. Where rights or
authority are unclear, the person chooses independent financial and legal
review. A support record cannot itself create a power of attorney or expand a
keeper, Director, or family member's scope.

**What this means in practice:**
The system can help a family write down what was promised, run the budget
without it, record a calm reset, and route an independent review. It cannot
move money, inspect unrelated accounts, make the recipient prove
“responsibility,” or present a conditional gift as free autonomy.

---

## What partners may and may not do

| Partners may | Partners may not |
|---|---|
| Consume the scoped event stream | Own or operate the Gate |
| Render zone coordinates, drift state, and consent metadata | Store copies of consent objects outside the sealed envelope |
| Build new surfaces (screens, volumetric, simulation) | Add aggregate cross-member visibility |
| Run their own sovereign instance | Connect instances through a central data layer |
| Request scoped feed keys for consented circles | Issue credentials or modify consent records |
| Verify proof receipts offline using the embedded VC | Override or bypass revocation |
| Surface the same weather the person sees | Add scores, nudges, or optimization targets |
| Record scoped support and transition events | Treat an informal promise as guaranteed income or infer authority from support |

---

## How to assess a new integration or surface

Ask these questions in order:

1. Does it require the Gate to open for unauthenticated requests? → Reject.
2. Does it store, transmit, or process consent objects outside the sealed envelope? → Reject unless the sealed envelope travels with them.
3. Does it create any path to aggregate cross-member visibility? → Reject.
4. Does it require the ability to ignore or delay revocation? → Reject.
5. Does it need to own the event bus rather than consume from it? → Reject.
6. Does it add scores, streaks, nudges, or optimization pressure to the person's data? → Reject.
7. Does it turn family support, assistance history, a gift, or a no-support finding into surveillance, automatic enforceability, or authority over unrelated finances? → Reject.

If all seven answers are no, the integration is compatible with the sovereign ops OS.

---

*This document is the reference handed to any partner considering integration with the sovereign ops layer. The invariants listed here are enforced in code. Reviewing the files listed above is the source of truth — this document describes them, it does not supersede them.*
