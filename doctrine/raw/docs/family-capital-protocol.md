# Family Capital Protocol

*Living family finance · Support, reliance, authority, transition, and release*

**Status:** Normative protocol contract for the Family Capital System. The
administration product that implements this contract lives in a separate
family-capital repository. This document defines the boundaries that product
must preserve.

---

## 1. Purpose

Money moves through families before it moves through a formal institution.
Parents pay down a mortgage. Grandparents cover a roof. A sibling advances
money for a wedding or a business. A monthly transfer becomes part of the
household's expected cash flow. A gift, a loan, an offer, and an investment
conversation can all occupy the same family story while carrying different
rights.

The Family Capital Protocol makes those differences visible.

It exists to prevent two opposite failures:

1. **Support becomes hidden dependency.** A household plans around a pattern of
   help that no one has named as committed, discretionary, or ending.
2. **Support becomes hidden authority.** A past transfer is later used to claim
   control over unrelated spending, property, borrowing, or family life.

The protocol does not decide which family member is generous, responsible,
grateful, or difficult. It records what was offered, what was accepted, what
was relied upon, what changed, and what remains within each person's scope.

> **Support should create runway, not rescue dependency.**

---

## 2. What this protocol is and is not

### It is

- a portable vocabulary for family capital;
- a record of support commitments and discretionary offers;
- a reliance and transition instrument;
- a boundary between financial rights and relational pressure;
- a contract for the Family Capital System's administration layer;
- a companion to the Family Kit's household governance and the Budget Kit's
  monthly cash-flow practice.

### It is not

- a substitute for a loan agreement, mortgage, security instrument, will, trust,
  or tax advice;
- a family court or a decision about legal enforceability;
- an investment adviser;
- a score of adult responsibility;
- a permission system for parents to govern adult children;
- a complete family-office accounting system;
- a replacement for the Goodbye Kit.

The protocol can preserve evidence and make scope visible. It cannot make an
informal arrangement legally formal after the fact.

---

## 3. The boundary between family capital and authority

Every arrangement has at least two separate scopes:

### Financial scope

What money, asset, purpose, repayment, security, or return is covered?

### Authority scope

What action, disclosure, approval, or remedy is expressly granted?

The second scope must never be inferred from the first.

The load-bearing rule is:

```text
authority(output) ⊆ explicitly granted authority(input)
```

A loan may create a repayment claim. A secured loan may create a security
interest. A purpose-bound gift may constrain the use of that gift if the
condition was stated and accepted. None of these automatically creates:

- total household-budget access;
- a veto over unrelated borrowing;
- control over a property that the supporter does not legally own or secure;
- authority over parenting or lifestyle;
- authority over future economic activity;
- a general right to inspect every account.

Family status is relational context, not an authorization credential.

---

## 4. Canonical terms

### 4.1 Gift

A transfer with no repayment claim. A gift may be unconditional or may carry a
specific purpose that was stated and accepted before the transfer. A purpose
does not become a general control right.

### 4.2 Loan

A transfer with a repayment obligation. The record should state principal,
interest, payment schedule, maturity, security, default treatment, and
hardship handling. If those terms are absent, the record must say they are
unknown or disputed rather than inventing them.

### 4.3 Standing support

A recurring transfer that the provider has committed to continue for a stated
period or until a stated condition. It may be included in a base-case budget
only when its commitment status is explicit.

### 4.4 Discretionary offer

An offer the provider may make or withdraw without an established future
commitment. Repeated discretionary offers are still recorded because they can
create reliance, but they are not counted as guaranteed income.

### 4.5 Emergency assistance

Help directed at an immediate essential need. It is not a general revolving
credit facility unless the parties explicitly create one.

### 4.6 Investment proposal

A request for capital in exchange for a defined ownership, return, repayment,
or risk position. A discussion, request for numbers, or silence after a
proposal is not a funded investment.

### 4.7 Security or collateral

A legally defined interest in a particular asset. A relational objection to
using an asset is not the same as a registered or contracted security right.

### 4.8 Reliance record

A dated record that a repeated support pattern affected planning or exposure.
It is evidence of the relationship's operating reality, not an automatic
finding of legal entitlement.

### 4.9 Settlement and release

A closing state in which the balance, obligations, security, unresolved items,
and future rights are stated. A relationship may continue after financial
entanglement ends.

---

## 5. Arrangement lifecycle

The administration system should use explicit states rather than a single
boolean such as `isLoan` or `isActive`.

```text
discussed
  → offered
  → accepted
  → committed
  → disbursed
  → servicing
  → withdrawn / transitioned
  → settled
  → released
```

Any arrangement may also enter `disputed` when parties disagree about what was
said, transferred, owed, or authorized.

### State meanings

- **Discussed:** the idea or need was raised; no commitment exists.
- **Offered:** a specific offer was made; acceptance is still pending.
- **Accepted:** the recipient accepted the stated offer.
- **Committed:** the provider accepted a future obligation with defined terms.
- **Disbursed:** money or an asset actually moved.
- **Servicing:** repayment, recurring support, or reporting is underway.
- **Withdrawn:** a future discretionary offer is no longer available.
- **Transitioned:** a committed or recurring arrangement is changing under a
  stated transition plan.
- **Settled:** the amount and remaining obligations have been reconciled.
- **Released:** the parties have recorded that the defined financial
  relationship is closed.
- **Disputed:** the system preserves both positions and does not silently
  resolve the dispute.

An offer that was never accepted must not become a debt. A transfer that was
repayable must not become a gift merely because the family later prefers a
cleaner story.

---

## 6. Minimum arrangement record

An implementation may add fields, but it must preserve these concepts:

```text
arrangement_id
parties
affected_household
arrangement_type
amount_and_currency
purpose_scope
commitment_status
date_offered
date_accepted
date_committed
date_disbursed
term_and_expiry
interest_or_fee
repayment_schedule
security_scope
authority_scope
disclosure_scope
revocability
notice_expectation
reliance_period
transition_plan
settlement_status
dispute_status
supporting_evidence
provenance
```

The record must distinguish actual events from later interpretations:

```text
provider said
recipient understood
money moved
recipient relied
condition was stated
condition was accepted
condition was later asserted
```

Those are different facts.

---

## 7. Core invariants

### Invariant 1 — No support by inference

Future assistance is not available capital unless its commitment status is
explicit. Historical generosity may inform context, but it cannot populate a
base-case budget automatically.

### Invariant 2 — No authority by gratitude

Gratitude, family seniority, or sacrifice does not create a general right to
govern another adult's finances.

### Invariant 3 — No retroactive conditions

A condition introduced after acceptance cannot be represented as though it was
part of the original offer. The record must preserve the time at which the
condition appeared.

### Invariant 4 — No silent role changes

Parent, donor, lender, investor, creditor, trustee, and steward are distinct
roles. A person may hold more than one role, but a role change requires an
explicit new agreement.

### Invariant 5 — Reliance is visible but not weaponized

Repeated offers and recurring transfers may create real reliance. The system
records that reliance without turning it into either automatic legal
entitlement or proof of irresponsibility.

### Invariant 6 — Disclosure is minimum necessary

The provider may receive the accounting needed to understand the specific
arrangement. The provider does not automatically receive unrestricted access to
the recipient's unrelated accounts, purchases, parenting, or future plans.

### Invariant 7 — Withdrawal has a state and a date

A withdrawn offer is recorded as withdrawn. It is not erased, and it is not
silently converted into a continuing promise. If a committed arrangement ends,
the change requires a transition or dispute state.

### Invariant 8 — Exit is a valid success state

The goal is not permanent family financial entanglement. A clean release is a
successful outcome even when the family relationship continues.

### Invariant 9 — No moral scoring

The system must not score gratitude, obedience, parental virtue, adult-child
responsibility, or investment worthiness as a proxy for authority. It records
facts, terms, decisions, and stated reasons.

### Invariant 10 — Legal rights remain independently sourced

Title, registration, security, trust, estate, and tax status must come from
authoritative legal or financial records. A family conversation may be
preserved as evidence of intent or dispute, but it does not rewrite title.

---

## 8. Failure to Launch Avoidance Protocol

“Launch” is not a moral test and not a demand that a family refuse help. It
means that the supported household can make decisions without relying on
uncertain capital or surrendering its autonomy to obtain certain capital.

### Phase 1 — Establish the baseline

Record the household's actual monthly position:

- essential operating costs;
- recurring support that is genuinely committed;
- debt service and interest;
- reserve and LOC exposure;
- property and security obligations;
- venture spending;
- childcare and family-growth costs.

The baseline must be readable without the provider being given control of the
household.

### Phase 2 — Reconstruct the support history

Record prior gifts, loans, recurring transfers, emergency help, mortgage
assistance, and repeated offers. Include dates and available evidence.

A twenty-year pattern is not the same thing as a single offer. The system must
preserve that difference.

### Phase 3 — Classify each relationship

Mark each item as gift, loan, standing support, discretionary offer, emergency
assistance, investment proposal, security, withdrawn, or disputed.

Do not use one family label such as “help” for all of them.

### Phase 4 — Run the independent-launch stress test

Calculate at least:

```text
Case A: all confirmed support continues
Case B: only fixed committed support continues
Case C: all discretionary support ends
Case D: support ends and a planned investment does not occur
```

The household's operating plan should not depend on Case A unless the
commitment is actually documented.

The stress test is descriptive, not punitive. It does not label a household
“wasteful” because its costs rose or because it invested in a worthy goal.

### Phase 5 — Give notice and transition

When support changes, record:

- what is ending or changing;
- the effective date;
- the reason, if the provider chooses to state one;
- whether a notice period applies;
- whether a taper or bridge exists;
- what remains owed;
- what authority does not change.

Discretionary assistance may be declined. The system must not convert that
decline into a retroactive claim that the recipient had no reasonable basis for
expecting the previously repeated pattern.

### Phase 6 — Settle and release

Close the relationship by recording:

- final principal;
- interest or fees;
- transfers and repayments;
- security release, if applicable;
- unresolved disputes;
- future-support status;
- disclosure end date;
- explicit absence of unrelated household-control rights.

The family can then choose continued relational contact without continuing the
financial ambiguity.

---

## 9. Reference case: mortgage payoff plus recurring family capital

A parent-funded mortgage payoff that is repaid with interest is economically a
loan or private mortgage arrangement, regardless of whether the family calls the
initial payment a gift.

If the same parents repeatedly offer to pay for roofs, septic work, weddings,
business needs, or other major expenses, the system should record two separate
things:

1. the actual mortgage-related obligation; and
2. the historical pattern of discretionary capital offers.

The second item may explain why the household planned around an expected capital
buffer. It does not automatically create a future right to another loan. It also
does not create parental authority over the household's property or borrowing.

If the parents later decline further help, the state changes to `withdrawn` or
`disputed`. The record must not say that the offers never existed.

If the parents object to a new LOC or mortgage, the system records the objection
separately from the property's legal status. Only a title record, registered
security, or valid agreement can establish a legal restriction.

---

## 10. Purpose-bound gifts and children's accounts

A gift directed to a child's RESP or other child-benefit account is a distinct
transfer type from support to the adult household.

Before treating it as an autonomy-preserving gift, record:

- the intended beneficiary;
- the subscriber or account controller;
- withdrawal authority;
- whether the contribution is unconditional;
- whether the gift carries any adult-household governance right;
- whether the gift can later be withheld as leverage.

Moving money to the next generation is not enough. The control structure must
also remain within the stated purpose.

---

## 11. Cross-repository implementation boundary

### This repository owns

- this protocol and its definitions;
- the authority and disclosure boundaries;
- the Failure to Launch sequence;
- the reliance and transition rules;
- the provenance and witness requirements;
- the legal limitations;
- deterministic positive and negative test cases for the protocol.

### The Family Capital System owns

- the Boardroom proposal workflow;
- family-member review and decision screens;
- capital-arrangement records;
- disbursements;
- repayment and interest calculations;
- statements and balances;
- property and household administration;
- RESP and other account workflows;
- settlement and release screens;
- product-specific roles, committees, and approvals.

The product may implement these rules differently, but it must not collapse
governance and administration into one record or infer authority from family
relationship.

---

## 12. The Goodbye Kit handoff

The Goodbye Kit is not the home for living family-capital negotiation. It may
receive a final continuity summary:

- what was owed;
- what was gifted;
- what was repaid;
- what was released;
- what remains disputed;
- who should be informed.

The Family Capital Protocol handles the living arrangement. The Goodbye Kit
handles what must remain legible when a person can no longer explain it.

---

## 13. Non-adversarial reset language

The protocol should support a respectful close without requiring agreement on
every interpretation:

> “We are no longer going to rely on future family lending or investment
> discussions. We will reconcile the existing arrangement separately, including
> the balance and payment terms. We will make our property and financing
> decisions through the appropriate legal and lending channels. We will provide
> transparency about the existing financial obligation, but not unrestricted
> control over our household finances.”

The purpose of the language is not to win a power struggle. It is to stop
feeding one.

---

## 14. Protocol test cases

An implementation is not aligned unless these cases remain distinct:

| Case | Required result |
|---|---|
| A parent discusses a possible loan | `discussed`; no debt and no available capital |
| A specific loan is accepted and transferred | `disbursed`; repayment terms are visible |
| A repeated discretionary offer is withdrawn | historical offer remains; future capital becomes unavailable |
| A provider adds a new condition after acceptance | condition is recorded as later asserted, not original |
| A lender demands unrelated bank statements | disclosure request exceeds scope unless separately agreed |
| A parent objects to property borrowing without legal security | objection is recorded; no technical property veto is created |
| A venture proposal receives no commitment | investment remains unfunded |
| A committed support arrangement ends | transition or dispute state is required |
| A balance is fully paid | settlement and release can close financial authority |
| A grandparent funds an RESP | beneficiary and control rights are explicit; no adult-household authority is inferred |

---

*The family is the first enterprise. Capital can support that enterprise without
owning it. A clean record lets help remain help, lets a loan remain a loan, and
lets an adult household become independent without having to deny what the
relationship actually was.*