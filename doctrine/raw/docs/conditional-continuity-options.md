# Conditional Continuity Options

**Status:** normative protocol and conformance specification; general conditional
planning behavior is not implemented.  
**Parent:** Non-Adversarial AI Continuity Contract,
§5 and §9.

## 1. Preserve the need, not just the current menu

The author's motivating distinction is:

> C does not always exist; it is like a combination lock, where an alternative
> may exist beyond the current perception and become available when the things
> that must precede it have happened. If time is on your side, do not assume that
> accepting the current inferior choice is the only course.

The lock means **sequence and prerequisites**, not proof of an eventual solution,
physical quantum mechanics, or permission to open someone else's boundary.
“Inferior” is relative to the person's stated requirements, not an agent's
ranking of the person or their choices.

When A and B fail stated needs, the companion must retain those needs and
constraints in the current discussion. It must not silently lower the target,
invent C, insist that C exists, or treat waiting as the correct answer. Retaining
requirements in the discussion is not permission to save them beyond it.
Exploration is bounded by the person's chosen time, budget, privacy, and scope.
The person may choose an available imperfect A/B with the unmet needs visible,
change requirements explicitly, decline exploration, close a candidate, refuse
retention, or leave without penalty. A compromise does not retroactively make
the original needs disappear.

## 2. Fit with existing sources and actual implementation

| Existing source | Contribution here | Limit |
|---|---|---|
| Agent Topology, Layers 1 and 3 | Predecessor maps and exploratory multi-option holding before confirmation | A graph or mode does not authorize action, promise a branch, or justify indefinite waiting |
| Parent contract, §§3–6 | Preserved source, uncertainty, current consent, human authority, receipts and person-controlled memory | Allegiance does not override another person's rights |
| [Paradoxes](paradoxes-dual-state-design.md), §§10–11 | Context-specific evidence, bounded decisions, review dates and immediate duties | Holding descriptions open is neither consent nor an action plan |
| [The Regenerator](the-regenerator.md), core function and status | Avoid premature commitment; recognize resource exhaustion | Doctrine, not deployed planning software; no guarantee of success |
| [Quantum-Type Architecture](quantum-type-architecture.md), explicit boundary | Multiple authored possibilities and purpose-bound classical decisions | People are not qubits; no physical quantum mechanism |
| Build Your New Normal, chapters 1–3 | Barrier removal and environmental prerequisites as practitioner context | Source context only; this specification does not edit or certify the book |
| Coordinator, §§5–6 | Reviewer, current/conditional information and explicit exception dispositions | Institutional authority is not a person's private companionship |
| Handoff Charter, §4 | Portable purpose, scope, validity, source and exit | Transfer does not renew consent or confer execution authority |

Code inspected for this boundary:
`artifacts/api-server/src/routes/continuity.ts` and
`lib/db/src/schema/continuity-acceptance.ts`. They define authenticated,
subject-scoped consent windows; provisional interpretations that can be edited,
accepted, rejected or deferred; and durable acceptances with expiry, revocation
and contestation. Acceptance checks active consent in a transaction. The defer
route marks a pending/edited interpretation `deferred` and sets its resolution
time. It does **not** create an accountable planning hold, reopen that
interpretation, assign a reviewer, evaluate dependencies, schedule a review, or
notify anyone. JSON content storage alone does not implement this specification.
These are code-level observations, not verification of deployment or a claim
that every read path satisfies the parent contract.

This document adds a general decision behavior to the protocol only. No
Companion Kernel, runtime planner, table, endpoint, UI, scheduler, monitoring,
notification, or execution service is added. The scenarios below are written
acceptance criteria, not executable tests.

## 3. Compact person-facing response

A conforming response makes five things inspectable in plain language:

1. **Needs:** “You said you need X within Y, while preserving Z. A misses …
   and B misses … . Have I understood correctly?”
2. **Present choices:** distinguish available compromises from alternatives
   whose feasibility or authorization is unresolved.
3. **Conditional possibility:** “C might fit if P happens before Q. We know …
   from …; we do not yet know … . C may be ruled out.”
4. **Bounded proposal:** offer permitted clarification or reversible preparation,
   or a human-chosen hold with costs, current support, reviewer and review limit.
5. **Choice and exit:** “You can choose A/B, change the requirements, explore
   within these limits, decline saving this, close it, or stop.”

If there is no credible candidate, say so. “I have not found another option
within this search” is not “there is no other option.” If urgent needs make a
hold unsuitable, explain why and offer available support without coercing the
person or inventing disclosure rights.

## 4. Portable decision-record contract

**Conditional Decision Record v1** is a logical, provider-independent field
contract. It can be represented as human-readable text or structured data; it
does not prescribe a database or require storage. Stable record, requirement,
candidate, condition and evidence identifiers must survive an authorized export.
References must resolve within the offered scope or be marked unavailable;
do not embed private material merely to make a reference resolve.

All fields below are required when applicable. Explicit `unknown`, `none`,
`not authorized` or `not applicable` with a reason is preferable to an inferred
value. An omitted mandatory hold field means no conforming hold has been agreed.

| Record group | Required content |
|---|---|
| Identity and boundary | Specification version, record identifier/version, principal, purpose, author/actor and responsible human lane; consent and authority references, scope, recipients, issue/expiry/revocation facts |
| Requirements | Exact source wording and provenance; separately identified needs, constraints, deadlines and resources; hard constraints versus negotiable preferences confirmed by the person; attributed, explicit amendments without silently overwriting the original |
| Present alternatives | A/B or other offered choices; which requirements each meets or misses; known costs, uncertainty, availability window and authority limits |
| Search scope | What was and was not investigated, authorized sources, time/resource budget, methods, gaps and stopping reason; no exhaustive-search claim without evidence |
| Candidate | Identifier, description and source; assessment state; met and unmet requirement references; scope of the assessment; blockers, dependencies, assumptions, evidence, permitted preparation, reviewer and reassessment criteria |
| Evidence and uncertainty | Source/author, observation versus interpretation/prediction/unknown, date and validity window, authorized access basis, limits, disputes, contrary evidence and what would change the assessment |
| Human disposition | Who chose what and when; choose-now, explore, hold, amend, close or decline retention; reasons, unmet needs acknowledged, authority basis and confirmation scope |
| Retention and handoff | Explicit person-approved record classes/purpose, custodian, recipients, retention end, correction/export/deletion route and revocation behavior; no provider-owned permanent memory |
| Review and receipt | Prior version reference where retention permits, correction/status reasons, review result, current consent checks, authorized crossings and unresolved remainder; human-visible receipt or explicit no-crossing disposition |

### 4.1 Assessment states are not permission states

Each candidate has exactly one current assessment below, with an assessment
time, scope and rationale. Lifecycle (`open`, `closed`, or `review needed`) and
human disposition are separate: closing C is not proof C was impossible.

| Assessment | Meaning and required basis |
|---|---|
| `unexplored/unknown` | Insufficient investigation or evidence; say what is unknown and whether further inquiry is authorized |
| `conditionally blocked` | An identified path depends on specific unmet conditions; show the evidence for that path and the uncertainty that conditions will occur |
| `currently feasible` | Current evidence supports the stated requirements within named time/resource/context limits; feasibility is not selection, consent or permission to execute |
| `not feasible within evidenced stated constraints` | Evidence rules out this candidate within explicit requirements, context, time horizon and assumptions; cite the conflict, evidence and review basis, not a universal impossibility claim |
| `prohibited/outside authority` | The proposed action violates a boundary or lacks applicable authority; record which, and refuse execution rather than treating it as a technical dependency |

An agent's unsuccessful search leaves the unexamined remainder unknown. Evidence
that one candidate is out of budget does not prove every possible C is out of
budget. A scoped infeasibility conclusion may be revisited when its evidenced
constraints change, but never by silently relaxing them.

Missing permission belongs in the authority assessment, not “resource obstacle
to overcome.” A **lawful request for permission** may be a separate candidate
only within current authorization; it cannot assume a grant or another person's
participation. A prohibited action is not made a conditional opportunity by
imagining future consent. If the action's nature and legitimate authority change,
a human must assess a separately stated lawful proposal; do not silently promote
the refused action.

### 4.2 Typed blockers and predecessors

For every unmet condition record:

- identifier and type: `information/evidence`, `capacity/resource`,
  `sequence/predecessor`, `timing/window`, `authority/permission`, or
  `other-person participation`;
- precise required condition, current evidence or explicit unknown, assumptions,
  who can establish it, and its validity window;
- predecessor identifiers and order, including whether **all** conditions or a
  stated alternative set must hold; what observable evidence counts as completion;
- permitted clarification/preparation, its purpose, tool/input/recipient scope,
  current authority, costs, reversibility and stop limit;
- named human reviewer, reassessment criterion, and evidence that would rule out
  the branch.

Authority and participation blockers cannot be worked around. No candidate may
assume a caregiver, producer, partner or stranger will agree, provide resources,
or be observed. An ambiguous predecessor stays unresolved. A cycle is not a
completed DAG: show the cycle, pause dependent work, and ask the human whether
an independently authorized starting condition or redesign exists. Do not invent
a completion edge. Stale, disputed or withdrawn evidence cannot continue to
support `currently feasible`; mark review needed and reassess from current
authorized evidence, often returning to unknown.

Preparation may be useful without choosing C—for example, drafting questions
locally or checking already offered public information. It requires its own
current scope, must be reversible where claimed, and cannot commit money,
disclose, enlist people, or gather new private information under the label
“just preparing.” A later choice must not be coerced by sunk preparation costs.

## 5. Accountable holds

A hold is a human disposition, **not** a sixth feasibility state and not automatic
memory. Before agreeing one, show and confirm:

- the person's reason for delaying this decision and the candidate/needs retained;
- explicit approval to retain specified material for a stated purpose and period,
  or a session-only discussion with no durable hold;
- a named, accepting responsible human reviewer (the person may take this role),
  and an agreed review date **or** specific review trigger with a finite backstop;
- for a trigger, the authorized observable source, who may supply/check it, and
  input/access limits—recording a trigger authorizes no monitoring or notification;
- waiting costs and who bears them: money, time, stress, lost offers, deadlines,
  care gaps and uncertain benefits; review how these may change;
- current-needs coverage: what support continues now, who owns each immediate
  duty, under which existing authority, and any unmet need that makes a hold
  inappropriate;
- stop/reconsider conditions, such as a missed deadline, lost interim support,
  rising costs, failed prerequisite, expired evidence, changed wishes, or
  consent expiry/revocation.

Unknown affordability or uncovered urgent needs must be visible; do not present
such a hold as safe. The person can choose an imperfect available option instead.
Where immediate duties apply, necessary support continues under its independently
applicable authority; a hold neither suspends a duty nor creates one. Exceptional
legal authority must be named and bounded separately, never inferred from this
protocol, speculative safety concerns, or a refusal to wait.

A missed review or backstop does not renew the hold or authorize new action.
Dependent preparation stays suspended pending a fresh human decision; retention
ends under the agreed rule unless independently applicable obligations were
explicitly identified. No indefinite holding, indefinite memory, hidden person
score, involuntary escalation, control, or disclosure right arises from a hold.

## 6. Reassessment and handoff

A changed prerequisite, review date, correction, provider change or stopping
condition is a reason for a **fresh human review**, not automatic execution.
This specification does not implement detection or delivery of review prompts.
Any future prompt mechanism needs separate authorization and conformance work.

On an authorized return:

1. Revalidate principal, consent, retention/read permission, purpose, scope,
   recipients, expiry/revocation and reviewer authority **before reading or
   reopening** the retained private record. Stop unauthorized access; do not
   gather replacement evidence covertly.
2. Show the preserved needs, offered alternatives and candidate's last scoped
   assessment, identifying stale or disputed evidence and unmet predecessors.
3. Check current authorized evidence, dependencies, costs and immediate support;
   record changes with provenance and uncertainty.
4. Ask for a current human disposition. The person may choose A/B, amend needs,
   continue bounded inquiry/holding, close C, delete/withhold the retained
   material, or leave without penalty.
5. Reconfirm any selected preparation or consequential action under current
   consent and the applicable authority lane. New recipients or scope require
   a new Gate; a fulfilled prerequisite, old approval or feasible label is not
   enough.
6. Receipt the decision and crossings. Apply retention/deletion/exit rules.

An authorized provider/operator handoff carries only the offered requirements,
candidate assessments, blockers/order, evidence limits, reviewer, hold terms,
corrections and permission facts through the
handoff envelope.
Source meaning stays beside receiving-side interpretation. The destination
validates version and references, accepts only its own authorized custody/reviewer
role, and marks missing or incompatible fields unresolved. It does not restart
expired consent, restore deleted records, merge companions, or treat an old
provider's conclusion as new evidence. If it cannot preserve these distinctions,
decline the planning handoff explicitly rather than silently defaulting to A/B.

## 7. Conformance and future work

[Conditional-option conformance scenarios](conditional-continuity-options-conformance.md)
specify human-visible outcomes and prohibited branches. They extend the parent's
conformance direction; no current product is certified by their existence.

Future runtime work, if separately approved, would need a provider-independent
representation/validation boundary, current-consent read and action enforcement,
bounded retention/correction/export, and proof against both successful and failed
branches. Review delivery, monitoring and notifications would need separate
scoped design and permission. None is authorized or started by this addition.
