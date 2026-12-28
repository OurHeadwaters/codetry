# Naming Things — Why the Field Knew and Built Nothing

*Doctrine. Archived May 26, 2026.*

---

## The sociophysics question

*Phil Karlton's line — "There are only two hard things in computer science: cache invalidation and naming things" — has been quoted as a joke for thirty years. The field built almost no discipline around it. Why not? And what would it look like to take the second half of that line as seriously as the first?*

---

## The answer

**The rename test is what makes the weave hold.**

**If renaming costs nothing, the word was decorative. If renaming takes something structural with it, the word was load-bearing.**

---

## Why the joke is a confession

Karlton's line is funny because everyone who has worked in a codebase recognizes it instantly. A name chosen in a hurry becomes a name inherited by the next person, and the next. The word drifts from the thing. The thing changes but the name stays. The documentation says one thing and the code does another, and no one can say exactly when the gap opened.

The field laughed, and then went back to optimizing the cache.

Codetry is what it would look like to treat the naming problem with the same rigor the field brings to the cache problem. Not a style guide. A discipline. One with failure modes, tests, a refusal protocol, and philosophical grounding.

The naming is the architecture. The code is the medium that makes the metaphor real, clickable, and runnable.

Choose a noun — Buckets, Practitioner, Standby — and the schema, the UI, and the verbs of the application follow from it. Rename it — Buckets → Categories, Practitioner → Founder — and the structure quietly changes shape underneath the name, without a type error, without a warning. The type checker passes. The build succeeds. The community loses something it cannot easily name because the word that would have named it is already gone.

This is not a code smell. It is a sociophysics event.

---

## The three failure modes

**Drift** — When a community's load-bearing noun is translated into a cleaner, more general, or more reusable noun without the community's recognition or consent. Drift is not announced as a loss. Each move feels like cleanup, like progress, like professionalism. It is invisible to the type checker and obvious to the person who handed you the word.

**Knowledge creep** — A word someone used in a kitchen ends up, three meetings later, as a different word in a deck. The concept stays; the noun wanders. No one made a decision. The word just moved, meeting by meeting, until it no longer pointed at the thing it was coined to name.

**Language drift** — The books becomes the ledger becomes the financial management module. The noun is swapped for a cleaner, more professional-sounding one. The original word is no longer in the room. The thing it held — the warmth, the specificity, the community origin — is no longer in the room either.

All three failure modes are quiet. None of them trigger a test failure. All three require the rename test to find them.

---

## The two naming tests

**The Both-States test** — For a primitive that moves between tempos (slow/fast, resting/activated, standby/deployed). Does the umbrella name hold in both states? If it bends to fit only one tempo, the system will eventually fork into two systems with two cultures.

*Standby* passes: "on standby" and "standby stock" are the same posture at different speeds. One word holds both tempos.

*The Common Pantry* failed: it could hold the slow side but could not hold an active fire call. *The Watch* failed: too fast-side-only. When a name only survives one of its two states, the name is doing half the work it was hired to do.

**The Both-Sides test** — For a primitive that lives in two dialects simultaneously (bright side / massity; kitchen language / institutional language). Does the umbrella name hold when explained to a band council elder and to an auditor in the same sentence? If one reading erases the other, the word fails. If both readings are simultaneously correct — and the collision between them reveals something true — the word passes.

*Translator, Filter, Censor, Glossary* all failed as Gate umbrella candidates; each survived as a sub-shelf. The word that passed — *Gate* — holds both the protective and the permissive readings at once. That's the test.

Both tests are applications of the rename test. If the word can be swapped for something narrower without the community objecting, it was not holding both states or both sides. It was holding one, and papering over the gap.

---

## The BLM Refused Words protocol

Some words carry collision risk — they already mean something, somewhere, to someone with authority over the space. When a collision is identified, the protocol is four steps:

1. **Flag** — A collision with an existing concept is identified and named.
2. **Examine** — Does the collision blur meaning, or does it unify? Two meanings can turn out to be the same boundary seen from different sides. That is not a collision. That is confirmation.
3. **Decide** — Blur: refuse. Unify: accept with an explicit note.
4. **Document** — The collision is recorded permanently, not cleaned away. The gap between the word and the refused alternative is part of the word's definition.

*Worked example — cap:* Almost refused because Headwaters is full of financial ceilings. Survived because in Headwaters, authorization is not separate from identity — a credential and a ceiling are the same object. *Cap* passes the Both-Sides test. Financial ceilings are now *limits* and *thresholds*, deliberately, to keep *cap* available for its identity meaning.

The Refused outcome is not failure. Refused is a first-class result. Protecting the word is more important than completing the translation. The document notes the gap. The gap is the doctrine.

*Living log:* **`shared/foundations/blm-refused-words-log.md`** *— the append-only record where new flag/examine/decide/document entries accumulate. Each decision is permanent.*

---

## The rename test

The rename test is the instrument that makes all of this operational.

Apply it to any noun in the system: can you rename it without the structure objecting?

If the answer is yes — if swapping the word costs nothing, if no schema needs to change, if no community member notices, if the tests still pass and the docs still read true — the word was decorative. It was a label attached to a structure that was not built around it. It can be replaced because it was never load-bearing.

If the answer is no — if renaming takes something structural with it, if the schema resists, if the community member who handed you the word says *that is not the same thing* — the word was load-bearing. The naming was the architecture. The code was the medium.

The rename test does not require any tooling. It requires asking: *if we changed this word, what would have to change with it?* The answer is the word's load.

A discipline built on this question is not a style guide. It is what Karlton was pointing at when he said naming was hard — and what the field declined to build for thirty years.

---

## The philosophical grounding

**Tao Te Ching, Ch. 22:** The way that names naming is not the eternal naming. The manuscript reads this not as a paradox to escape but as a first instruction: the name is always downstream of the thing. The discipline is keeping the name close enough to the thing that the distance between them is survivable.

The naming discipline is not about finding the perfect word and fixing it forever. It is about staying close. Noticing the drift before it becomes a gap. Running the rename test before the structure has moved on without the name.

**The Haudenosaunee seventh generation test:** A decision is not finished until its consequence for the seventh generation (~175 years) has been named. Codetry's bet is that the names a community coins for its own systems are the things likeliest to survive those horizons — because they are the things the community can hold without an outside contractor, a platform licence, or an institutional login.

The seventh generation test and the rename test are the same discipline at different scales. One asks: *will this hold in 175 years?* The other asks: *will this hold if we try to swap it?* A name that passes the rename test is already passing the seventh generation test. It cannot be removed without structural loss. It belongs to the people who built the structure around it.

This is the codetry thesis: the names a community coins — Kitchen Table, Standby, Gate, Salt Box, Practitioner, the Aquifer — are the most durable infrastructure they will ever build. They cost nothing to run. They require no server. They cannot be platform-deprecated. They hold the shape of the work across every generation that inherits the vocabulary.

---

## Cross-references

The rename test surfaces in several existing foundation files. This doctrine is the named source.

- **The adaptor doctrine** — `shared/foundations/adaptor-doctrine.md` — *"Name the things you would never want to miss."* Name before you miss it is the rename test applied preventively: identify the load-bearing words before the structure they hold becomes invisible.
- **The Ethos Verification Loop** — `shared/foundations/ethos-verification-loop.md` — *"If renaming costs nothing, the word was decorative."* The badge is the community's permanent witness that the name was load-bearing; you cannot rename "I value showing up for my neighbours" after the act is in the record.
- **The Codetry Pass / Technocracy Firewall** — `shared/foundations/codetry-pass-technocracy-firewall.md` — the naming ceremony at the Gate: before any data crosses the Zone 0 boundary, three things must be named — what is crossing, who receives it, what it cannot be used for. The pass is decorative if the naming can be skipped. The Gate is real if it cannot.
- **The Scale Gate** — `shared/foundations/scale-gate-doctrine.md` — *"Holding the line at the Gate is not refusal. It is the naming ceremony."* Scale fails when someone at the boundary agrees to translate without naming what changes. The naming ceremony is the mechanism that prevents scale failure.
- **The Salt Box Self-Model** — `shared/foundations/salt-box-self-model.md` — *"Load-bearing names survive the test of changed conditions."* The Salt Box is the invariant; the words that describe it — Zone 0, the Home, the center — survive changed conditions because they were built around the actual thing, not around the current platform's preferred vocabulary.

---

*Declared May 26, 2026. Sociophysics challenge #4: the field knew naming was hard and built no discipline around it. Codetry is that discipline.*
