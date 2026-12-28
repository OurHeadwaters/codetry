# Phone-as-Untrusted — Interim Doctrine

*August 2026. Operative until a conforming portable sovereign device exists. This rule must appear in care-surface onboarding so the trust boundary is honest.*

---

## The Rule

> **Treat current phones as endpoints with residual trust, not sovereign guarantees.** They can capture, display and protect material using supported security controls, but a compromised endpoint can expose plaintext or keys before or after a Gate crossing.

“Untrusted” is a threat-model posture, not evidence that phones continuously record
or that all hardware protection is useless. Supported hardware-backed keys,
passcodes, encryption, sandboxing, permission controls and timely updates reduce
risk. The Gate's enforcement is not independent of endpoint or server compromise.
This is general doctrine, not a statement about a particular Pixel configuration.

---

## What "Untrusted" Means in Practice

| Action | Ruling |
|---|---|
| Running the Gate application on a phone | Permitted within the declared endpoint/runtime threat model; compromise can defeat enforcement |
| Treating phone-resident data as Gate-sealed | A policy seal is not proof the OS, extensions or compromised application cannot read displayed plaintext |
| Holding the XRPL DID private key on a phone | Use supported secure key custody, strong unlock protection and a tested independent recovery plan; do not assume every wallet uses hardware-backed keys |
| Using phone sensors (camera, microphone) inside a session | Obtain purpose-specific permission, use available indicators/controls and investigate anomalies; no claim of continuous recording or verifiable physical sensor-off |
| Storing sealed carriers on-device | Encrypt at rest, control keys and test recovery. Public anchoring is optional provenance, not a secrecy requirement |

---

## Behavioural Rules for Care-Surface Use

These rules apply until a conforming portable sovereign device (see `portable-sovereign-device-spec.md` (archive reference, not in public set)) is available:

1. **Close deliberately.** Confirm current consent, authorized recipients, storage and retention before keeping a care record. Completion alone is not acceptance. Declining a public anchor must not prevent private continuity.
2. **Use sensor controls without guarantees.** Check permissions and indicators, minimize capture, and choose a quiet/private setting where appropriate. A camera cover addresses the camera, not the microphone, OS or copied data. These controls reduce risk; they do not prove absence of compromise.
3. **Separate content from proof.** The authorized source record and its readable context are the record. A Completion Proof is a historical witness, not the content, authorship, secrecy or current consent. Do not put sensitive content or stable personal identifiers on-chain.
4. **Name backup custody.** Do not allow automatic unreviewed cloud copying of raw keys or session tokens. Prepare an encrypted offline recovery copy with separately held recovery material and a chosen, bounded keeper if needed. Losing the only key may make records irrecoverable; test restoration before relying on the plan.
5. **Session end = minimize.** Closing a session should remove application-held decoded content/drafts and invalidate its scoped authority as appropriate. This is an acceptance requirement, not proof every current surface clears tokens, JavaScript memory, OS snapshots, screenshots or backups. Ending one care session is not automatically signing out of every app.

---

## Communication to Practitioners and Members

This interim rule should be communicated as a trust boundary, not a flaw:

> "We use phones for access and capture with their available security controls. They are not guarantees of secrecy: the device, application, server and chosen recipients remain trust boundaries. We will explain what is stored, who may read it, what can be revoked, and how to recover or leave. A ledger proof does not protect the phone or erase copies already disclosed."

Practitioners running care sessions should document in their runbooks that phone-based sessions carry this caveat.

---

## What Future Conforming Hardware Would Change

- A conforming design would hold supported keys in a secure element and provide tested sensor controls.
- Any sensor-off attestation must state exactly what hardware/firmware it covers.
- The cross-stack handoff contract (`cross-stack-handoff.md` (archive reference, not in public set)) would govern portable device → spatial surface.
- Hardware conformity would not remove server, provider, recipient, update-chain or recovery trust. Retire this interim doctrine only after independent evidence and an approved replacement boundary, not merely because a device is marketed as sovereign.

The Privacy Acceptance Contract governs these
claims. This document changes no device guide or deployed care-session behavior.

---

*Retire this document when at least one conforming device (meeting `portable-sovereign-device-spec.md` (archive reference, not in public set)) is in active use in care sessions.*
