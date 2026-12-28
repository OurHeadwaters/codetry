# The Ecosystem Care Loop

*Doctrine. Declared July 4, 2026. Companion to `ethos-verification-loop.md` (archive reference, not in public set).*

---

## What this is

Ecosystem Care is a second track inside Helping Hands, running alongside the general T1/T2/T3 labour track without changing it. Where the general track builds standing through neighbour-to-neighbour work, Ecosystem Care builds standing through keeping the app itself healthy: testing, triaging bugs, and supporting fellow stewards. It exists so the Aquifer's own upkeep is done by the watershed, witnessed the same way as everything else here — not outsourced to paid SaaS-style staff.

At the top of that track sits a co-signed trust tier: **Steward/Mediator**. It grants real moderation power — mute, remove, mediate, ban — but only after a second, already-active Steward/Mediator witnesses the promotion. No one can bootstrap the tier alone.

---

## The four levels

| Level | Name | Threshold |
|-------|------|-----------|
| EW1 | Watching | fewer than 3 recorded Ecosystem Care tasks |
| EW2 | Learning | 3+ recorded |
| EW3 | Practicing | 6+ recorded |
| EW4 | Teaching | 6+ recorded **and** 3+ witnessed for others |

EW4 (Teaching) is the eligibility floor for a Steward/Mediator nomination — not an automatic grant. Reaching it opens a door; it does not walk you through it.

---

## A witnessed trust tier, not a job title

Steward/Mediator is granted the same way everything of consequence is granted here: by a witness who was there, not by a title conferred from above.

- **Nominate** — an EW4-eligible member is nominated for `steward` or `mediator` role.
- **Co-sign** — a *different*, already-active Steward/Mediator must confirm the nomination before it activates. Self-cosign is rejected. A nomination sits in `nominated` status, inert, until that second signature lands.
- **Active** — once co-signed, the member holds real moderation authority.

This mirrors the Name → Act → Verify loop: the nomination names the claim, EW4 standing is the act that earned the claim, and the co-sign is the community verifying it. It is deliberately not self-service, and it is deliberately not a permanent employment-style credential — it can be revoked the same way it was granted, by record, not by decree.

---

## Moderation severity table

Every moderation action is written to a visible, permanent audit log — attempted and confirmed alike. Severity determines how much confirmation an action needs before it takes effect:

| Severity | Example | Confirmation |
|----------|---------|---------------|
| **Low** | Obvious spam, duplicate posts | Applied immediately, solo. Still logged and auditable. |
| **Medium** | Content removal, temporary mute | Requires a second, different active Steward/Mediator's confirmation before it takes effect. |
| **High** | Longer bans, mediation outcomes | Requires a second confirmation; may additionally carry a council-review flag for the harder cases. |

No action — at any severity — is invisible. The audit log is the record that trust was exercised, not just held.

### Reversal rights

Any active Steward/Mediator — not only the one who filed the original action — may propose reversing an action that took effect (`applied` or `confirmed`). A reversal follows the exact same severity table as filing a new action: a low-severity reversal is solo and immediate, medium/high reversals need a second Steward/Mediator's confirmation. A reversal is written as its own new audit row, linked back to the action it reverses — the original row is never mutated or deleted, so the full history (act, and any reversal of it) stays intact and legible. An action can only be reversed once at a time (no stacking reversals on top of a pending reversal), and a reversal row cannot itself be reversed.

### The 24-hour confirmation window

A medium or high severity action sitting in `pending_confirmation` for more than 24 hours automatically expires — it moves to `expired` and no longer takes effect. This applies equally to original filings and to proposed reversals. Expiry is not a silent drop: the expired state is visible on the moderation log, and the original filer can simply re-file if the action is still needed. This keeps the second-confirmation requirement from becoming an indefinite limbo.

### Zone 4 escalation

When a high-severity action (or high-severity reversal) is filed with council review requested, it is not just a stored flag on the row — it is immediately surfaced through a distinct, queryable Zone 4 escalation list, separate from the general Steward audit log. Each escalation carries an `open`/`resolved` state that Zone 4 governance can move once the harder case has been looked at. This is the real hand-off point between Steward/Mediator-level moderation and Zone 4 governance — a visible queue, not a flag nobody reads.

---

## The Eave Rule, applied to Ecosystem Care

Some Ecosystem Care tasks require touching private or household data to do the work (support triage, bug verification on a real steward's account). Those tasks are flagged `touchesPrivateData`, and accepting one is gated behind an explicit privacy-acknowledgement ceremony at the moment of acceptance — not a one-time blanket permission. The worker affirmatively confirms they will treat what they see as confidential, act only within the scope of the task, and never carry it beyond completing the work. This is the same discipline the Eave Rule requires everywhere else in the watershed: nothing crosses the boundary between private and communal without a named, recorded crossing.

---

## Funding: escrow, not a paid tier

Token compensation for verified Ecosystem Care work is escrowed against the posting steward's Community Money Machine — drawn from **The Reserve** or **The Future** bucket, never a new fee or subscription. The escrow is held from the moment a task is accepted and released only once a third-party witness confirms the work was done. If a task is cancelled before witnessing, the hold is released back untouched.

This is deliberately transparent: every escrowed hold, release, and payout is traceable to a specific machine, bucket, and task. No SaaS-style paid support tier is introduced by this track — compensation flows through the same bucket-and-witness discipline as every other Community Money Machine transaction, just triggered by a different kind of labour.

An optional, small **commitment fee** may apply only when claiming an on-call shift (not regular task work). It is escrowed the same way, refunded on completion, and forfeited only if the shift is dropped without cover. It is never a recurring charge.

---

## The on-call pool

Continuity for urgent issues (a broken deploy at 2am, an active dispute needing mediation) comes from a rotating pool of already-active Stewards/Mediators claiming on-call shifts — reusing the same post/accept/complete/witness lifecycle as any other Helping Hands task, just tagged `isOnCall`. This is accountability by claimed shift, not employment. No one is on a schedule they didn't choose; no one is paid a salary for being available.

---

## Relationship to the general track

Ecosystem Care standing (EW1–EW4) is entirely separate from the general Helping Hands T1/T2/T3 tiers. A member can hold any combination of the two — high general standing with no Ecosystem Care activity, or the reverse. Nothing about this track changes the general track's tiers, task flows, or witnessing rules.

---

## Companion doctrine

- `ethos-verification-loop.md` (archive reference, not in public set) — the Name → Act → Verify loop this track's nomination/co-sign step mirrors
- `eave-entry.md` (archive reference, not in public set) — the Eave Rule this track's privacy-acknowledgement ceremony applies
- `docs/the-gate.md` — the membrane discipline behind naming what crosses a boundary
- `community-money-machine.md` (archive reference, not in public set) — the bucket structure (Reserve/Future) this track's escrow draws from

---

*Declared July 4, 2026, alongside the Ecosystem Care track and Steward/Mediator trust tier inside Helping Hands.*
