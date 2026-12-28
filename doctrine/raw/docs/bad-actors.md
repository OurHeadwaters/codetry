# Bad Actors

*The load-bearing classification name for the Gate hardening layer. Read `docs/the-gate.md` for membrane doctrine and `gate-overview.md` (archive reference, not in public set) for the interoperability implementation. This file roots the naming and provides the operational vocabulary used at every layer of the stack.*

---

## The name

**Bad Actor** — definite article optional in formal schema: `bad_actor`.

This name is behavioral and observable, not essentialist or fear-based. It applies equally to a compromised integration key, a misaligned AI agent, a human operator acting outside granted scope, or any influence that fails authentication or violates the boundary. Fear is not the engine. Clarity and enforcement are.

---

## Formal definition (Codetry / Headwaters)

A **Bad Actor** is any entity (human, system, agent, process, or influence) that:

1. Attempts to cross a Gate boundary without valid authentication or granted scope, **or**
2. Possesses valid credentials but acts outside its declared and observed trust parameters, **or**
3. Exhibits patterns that the anomaly layer flags as `volume_spike`, `lateral_movement`, `quarantined_active`, `unknown_entity_surge`, `rate_limit_pressure`, or equivalent.

Once classified as a Bad Actor, the entity is subject to the full hardening stack: logging, classification escalation (→ `quarantined` or `unknown`), rate-limiting, soft/hard revocation, and permanent memory in the crossing log.

---

## Why the trust parameters exist

Trust parameters exist solely to distinguish legitimate actors from Bad Actors in real time. They are not arbitrary restrictions — they are the measurable contract that keeps the system fail-closed and the protected zone coherent. When the contract is broken, the entity becomes a Bad Actor by definition and is handled accordingly.

---

## Multiplicity — one name, five simultaneous functions

| Function | What it means |
|---|---|
| **Detection surface** | What the Gate and anomaly detector are watching for |
| **Classification target** | Why `entityClass` moves from `trusted_sibling` / `external_partner` toward `quarantined` / `unknown` |
| **Revocation trigger** | The condition that stamps `revokedAt` and enforces 403 |
| **Shared language** | Humans say "Bad Actor," systems log `bad_actor`, AI agents reason `isBadActor(entity)` |
| **Spectrum slide** | Works identically in software M2M, physical access, energetic/intent boundaries, and any future layer that inherits the Compass |

---

## Operational language

**Compass one-liner (people ↔ systems ↔ agents):**
> "We do not fear Bad Actors. We detect them, classify them, revoke them, and remember them — so the Gate stays clean."

**Daily phrasing by layer:**

| Layer | Phrase |
|---|---|
| Human | "That behavior is a Bad Actor pattern — revoke." |
| System log | `reason: "bad_actor"` |
| Alert title | `"Bad Actor detected: <rule name>"` |
| AI agent reasoning | `if isBadActor(entity) → enforce quarantine / revoke` |

---

## Implementation surface (as of this version)

### Schema

`gate_entities.bad_actor_detected_at` (nullable timestamp) — stamped on first anomaly alert against a registered entity. Only stamped once (first detection). Does not replace `entityClass`; supplements it.

`gate_anomaly_alerts.title` (nullable text) — human-readable alert title. Populated by the detector at insert time. Always of the form `"Bad Actor detected: <rule>"`.

### Detector alert titles

| Rule ID | Alert title |
|---|---|
| `volume_spike` | Bad Actor detected: volume spike |
| `quarantined_active` | Bad Actor detected: quarantined entity active |
| `lateral_movement` | Bad Actor detected: lateral movement |
| `rate_limit_pressure` | Bad Actor detected: rate limit pressure |
| `unknown_entity_surge` | Bad Actor detected: unknown entity surge |

### Auto-quarantine

When a `critical`-severity alert fires for a known entity, `autoQuarantineEntity()` immediately reclassifies `entityClass = 'quarantined'` and invalidates the entity cache. This is the automated Bad Actor enforcement path. The `badActorDetectedAt` timestamp is also stamped at this point.

### Revocation

An admin can restore a mis-classified entity via `POST /api/admin/gate/entities`. Clearing `entityClass` back to `trusted_sibling` or `external_partner` does not clear `badActorDetectedAt` — the first-detection record is permanent (crossing log integrity).

---

## What the Gate sees vs. what the admin sees

| Signal | Gate (real-time enforcement) | Admin panel |
|---|---|---|
| Invalid key | 401 before entity lookup | Logged as anonymous crossing |
| Valid key, revoked entity | 403 + crossing logged | `revokedAt` visible on entity |
| Known entity, anomaly fired | Crossing allowed; detector flags async | Alert row with `title: "Bad Actor detected: ..."` |
| `quarantined` entity, live crossing | 403 + crossing logged | `quarantined_active` alert, auto-quarantine already applied |

---

*See also: `docs/the-gate.md` (membrane doctrine), `gate-overview.md` (archive reference, not in public set) (API layer + anomaly detection build), `docs/technical-conventions.md#adding-a-new-gate-integration` (integration checklist).*
