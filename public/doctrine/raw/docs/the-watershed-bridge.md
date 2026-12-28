# The Watershed Bridge

*Doctrine · Headwaters*

---

## The Problem It Names

A steward running more than one Machine faces a friction the current Arc does not address: to understand the whole watershed, they must visit each spring separately. Click into Machine A. Read its numbers. Navigate back. Click into Machine B. Try to hold both in working memory while making a decision about neither one specifically. Then consider whether the Eave Flows are correctly balanced across both. Then wonder what the Sandman gauges are telling them about each one before they open Xaman.

This is Gap 1: **switching friction at the whole-watershed level.**

Gap 1 is not a UX inconvenience. It is a structural problem in a system built around the idea that a steward holds the whole — not each machine in sequence, but the pattern they form together. A steward who can only see one spring at a time cannot read the watershed. They can only read water.

The Watershed Bridge is the screen that closes Gap 1.

---

## What the Bridge Is

The Watershed Bridge is a single steward view — private, authenticated — that holds all of a steward's Machines on one surface, with enough resolution to act without drilling in.

It is not a dashboard in the management-software sense. It is not a summary report. It is the kitchen table pushed out to span the whole watershed: everything the steward tends, laid flat in front of them, with the gauges already running.

The Bridge has three sections.

### The Big Water Tower

At the top: the steward's combined position. Total revenue across all Machines in the current month. The four buckets in aggregate. The aggregate Eave Flow outflow. Not the breakdown — the whole. This is the first number a steward needs when they sit down. How much water is in the system right now?

The Big Water Tower answers that question before the steward has to ask it.

### The Three Springs Table

Below the tower: one row per Machine. Each row shows the Machine's name, its current month revenue, its four bucket allocations, any active Eave Flows, and its Sandman gauge readings (FrustrationIndex and AvalancheHealthScore). The row is scannable. It is not compressed — every meaningful number is present — but it is arranged so a steward can read all three springs in a single sweep.

The springs table does not require drilling in. It holds enough to act.

Quick actions are available inline: record a monthly entry, open a Kitchen Table Report, view the machine detail page. These are the only actions a steward should need from the Bridge surface. Anything more complex belongs in the Machine's own page.

### Quick Actions Rail

Below the table: cross-machine actions that span the whole watershed. Start a new Eave Flow. Review the Helping Hands standing across machines. Check the aggregate Kitchen Table Report for all machines combined. Open Xaman. The quick actions rail is the Bridge's claim that the whole-watershed view is not just readable but operable — a steward should be able to complete their common weekly work without ever leaving the Bridge.

---

## The Sandman Gauges on the Bridge

The Sandman Stress Test produces two readings per Machine:

**FrustrationIndex** — the degree of friction inside the Machine's current operating pattern. High frustration means something is not flowing. A machine running smoothly has a low FrustrationIndex.

**AvalancheHealthScore** — the structural stability of the Machine's bucket balance. A high score means the Machine can absorb a revenue shock without the bucket structure failing. A low score is an early warning: the avalanche is already loading.

On the Bridge, these two readings appear as gauges inside each Machine's row in the springs table. The steward reads them at a glance. They do not explain themselves — the steward who has run the Sandman Stress Test on each Machine already knows what the readings mean. The Bridge surfaces the current value; the interpretation lives in the steward.

### Gauge-Driven Recommendations

The Bridge uses the gauge readings to generate per-machine recommendations. These are not instructions. They are observations the system has made that the steward may not have made yet.

- A Machine with a high FrustrationIndex and a low AvalancheHealthScore gets a quiet flag: *consider pausing new Eave Flows until the bucket structure stabilises.*
- A Machine with a low FrustrationIndex and a high AvalancheHealthScore gets a different note: *this spring is running cleanly — a good time to record the month and assess the Eave Flow ceiling.*
- A Machine in the middle range gets no recommendation. The gauges are informational. The recommendation layer only speaks when the pattern is clear enough to be worth naming.

Recommendations are a gentle surface. They do not interrupt. They appear below the machine row, in a smaller register, only when the reading is unambiguous.

### The Honey Principle

The Honey Principle governs what the Bridge will and will not do with the gauge readings.

*Honey does not push.* It flows when conditions allow. It holds its shape when conditions do not.

The Bridge will not enforce a recommendation. It will not lock a Machine or prevent a record from being entered because the FrustrationIndex is high. It will not create a workflow that requires a steward to clear a gauge before proceeding. Enforcement is not the Bridge's function.

What the Bridge will do: hold the reading visible. If a steward enters a new monthly record on a Machine with a flagged AvalancheHealthScore, the Bridge notes it. The record is entered. The flag does not disappear. The steward carries both.

This is the Honey Principle in operation: the Bridge is a holder, not a gatekeeper.

---

## How Gauges Are Set

Gauge values are set manually by the steward, based on their Sandman Stress Test results.

The Stress Test is a practitioner walk-through that produces a reading for each Machine. The steward completes it, arrives at a FrustrationIndex and an AvalancheHealthScore for each spring, and enters those values in the Machine's settings. The Bridge then reads them.

This is the first-generation gauge pattern: **human-evaluated, manually entered, practitioner-owned.** It is not automated. The steward is not being measured by a system. The steward is providing the system with what they already know.

Data-derived gauge updates are named as future work. When a Machine has enough monthly entry history, the system will be able to derive a provisional AvalancheHealthScore from the bucket trend — how often has the Reserve bucket been drawn down, how consistent is the revenue pattern, how close to the structural floor has the Machine come? That derivation is not built yet. The manual pattern comes first because:

1. The practitioner's pattern recognition is more accurate at low data volumes than any model.
2. The steward needs to trust the gauge before they will act on it. Trust comes from having set it themselves.
3. A system that derives scores the steward didn't participate in is a different kind of instrument — closer to surveillance than to a held reading. The Bridge is not that.

When data-derived gauges are introduced, they will be advisory inputs to the manual gauge, not replacements for it. The steward retains the right to override the derivation and explain why.

---

## The Three Stress Tests

Before the Bridge is built, three tests validate whether it is doing what it claims.

### The Walk-Through Test

A steward opens the Bridge and, without any instructions, completes their normal weekly check-in. They should be able to: read the Big Water Tower, scan all machine rows, identify the Machine that needs attention this week, enter that Machine's monthly record, and close without friction.

If the steward opens a machine detail page to find information they should have been able to read from the Bridge row, the Bridge failed the walk-through.

### The Messy-Day Test

A steward opens the Bridge on a day when one Machine has a high FrustrationIndex, one Eave Flow is overdue for review, and a Helping Hands task was completed yesterday but not recorded. The Bridge should surface enough context for the steward to know which of these three things to do first without having to click into any of them to find out.

If the steward has to make three separate navigations to understand their situation, the Bridge failed the messy-day test.

### The Paper Prototype Test

Before any code is written, the Bridge is drawn on paper. A steward who was not part of the design reviews the paper prototype and describes what they think each section is for. Their description should match the intent. If it does not, the layout is wrong — not the steward's interpretation.

The paper prototype test is the Bridge's version of the Gate's Refused shelf: it names what cannot be built into the interface by testing whether the un-built version communicates. If the paper prototype fails, no amount of polish on the built version will fix the underlying confusion.

---

## Relationship to Existing Instruments

The Bridge does not replace any existing instrument. It holds them together.

**The Aquifer** is where the Bridge lives — the private steward portal, already the home of the Machine list, the monthly entry forms, and the Kitchen Table Report. The Bridge is a new view inside the Aquifer, not a separate surface.

**Kitchen Table Reports** remain the primary document for financial review. The Bridge's Big Water Tower is a live summary, not a report. When a steward needs to share, print, or review a formal record, they go to the Kitchen Table Report. The Bridge is where they decide whether it is time to pull one.

**Helping Hands** surfaces on the Bridge because labour and budget are not separable. A Helping Hands task completed on a Machine's behalf affects that Machine's real operating picture even before money changes hands. The Bridge holds this connection visibly.

**The Sandman Stress Test** is the upstream instrument that produces the gauge values the Bridge displays. A steward who has not run the Sandman Stress Test on a Machine does not have gauges for that Machine. The Bridge is honest about this: empty gauge slots are not zero readings. They are unset readings. The difference matters.

**Xaman** (XRPL wallet) connects to the Bridge through the on-chain bucket coverage view. A Machine's AvalancheHealthScore is more meaningful when the steward can also see how much of the bucket target is covered by the on-chain balance. The Bridge holds both: the Sandman reading and the balance against the fiat target. Xaman is where the steward moves value. The Bridge is where they decide whether to.

---

## What the Bridge Is Not

The Bridge is not an analytics surface. It does not produce trend lines, projections, or performance scores. It holds the current state clearly enough that a practitioner can read it.

The Bridge is not a notification system. It does not send alerts, push summaries, or prompt the steward to return. It is available when the steward arrives. It does not come looking for them.

The Bridge is not the source of truth for any number it displays. The Machine records are the source of truth. The Sandman readings are the source of truth for the gauges. The Bridge reads from those; it does not hold primary data.

---

*Read this file before building any Bridge screen in the Arc, adding Sandman gauge inputs to any Machine settings form, or designing any multi-machine summary surface.*

*Companion doctrine: `the-primitives.md` (archive reference, not in public set) (the household as Zone 0 center — the Bridge holds Zone 1 from that center), `docs/the-gate.md` (the Honey Principle is the Gate's Eave Rule applied to the recommendation layer: generosity flows through named openings, not pressure), `eave-entry.md` (archive reference, not in public set) (the Bridge's inline actions are threshold crossings — they must not be entered carelessly).*

*Instruments the Bridge integrates: the Sandman Stress Test (`docs/the-sandman-stress-test.md` — gauge source; defines FrustrationIndex and AvalancheHealthScore, how they are produced, and how to interpret all four reading quadrants), Kitchen Table Reports (steward's formal record surface), Helping Hands (`the-helping-hands.md` (archive reference, not in public set) when written), Xaman (on-chain balance context).*
