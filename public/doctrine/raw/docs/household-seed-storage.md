# Household Seed / Storage Model — Decision Doc

*Pre-Phase 0 Foundation · Filed July 2026*
*Decision document only — no code, schema, or API change.*

*Companion docs: `decentralization-roadmap.md` (archive reference, not in public set), `xrpl-foundation.md` (archive reference, not in public set), `docs/aquifer-sovereignty.md`, `docs/the-gate.md`, `the-founding-drift-did.md` (archive reference, not in public set)*

---

## Purpose

This document locks the custody model for household-level cryptographic keys before any Zone 0 or Zone 1 code builds on it. Three distinct objects exist in this system with different holders, different threat models, and different recovery paths. Collapsing them into one answer would produce the wrong answer for all three.

The Aquifer Sovereignty doctrine already names the principle: *sound money without an issuer; identity without an institutional owner.* This document names how that principle is operationalized at the household level.

---

## The Three Objects

The first architectural decision this document makes: **household key** is not a single thing. Three objects exist here, each with a distinct custody model.

---

### Object 1 — The Zone 0 Household Identity Key

**What it is:** A cryptographic keypair that anchors the family's long-form identity across lifecycle instruments — the Goodbye Kit, the Earth Kit, learning handoffs, and any future household-level XRPL anchoring. This is the family's name on the water: not a login credential, not a financial instrument, but an identity anchor that should be able to outlast any single platform, device, or steward.

**Who holds it:** The household. Specifically: the adult steward(s) of the household jointly. Not the Aquifer. Not any server. Not any custodial service.

**Generation:**
- Generated client-side, on a device the household controls, using a cryptographically secure entropy source (browser `crypto.getRandomValues()` or equivalent — never `Math.random()`).
- Key pair format: use only the classical format required by the selected integration (currently Ed25519 or secp256k1). Neither is post-quantum; custody guidance here does not select or implement a PQ algorithm.
- Generation happens in a browser session or a dedicated offline ceremony — not in any server process.
- The Aquifer API server never receives the private key or the seed phrase. Not in a request body, not in a log, not in a memo field.

**Storage after generation:**
- **Primary:** Paper backup of the seed phrase (BIP-39 or equivalent human-readable mnemonic), written by hand, stored physically by the household — not photographed, not stored in cloud notes, not emailed.
- **Secondary (optional, household's choice):** Encrypted local file, where the encryption key is derived from a passphrase the household holds in their heads and nowhere in the system.
- **What the Aquifer stores:** The public key / wallet address only. Never the seed, never the private key, never the mnemonic.

**Recovery:**
- **Device loss:** Paper backup is the primary recovery path. The seed phrase reconstructs the keypair deterministically. No server-side recovery path exists or should exist — recovery through the Aquifer would require the Aquifer to hold the key, which it must not.
- **Death or incapacity:** Paper backup must be in a location the household's trusted person knows about. This is a social problem, not a technical one. The system names it but cannot solve it technically. Practical guidance: the same physical envelope as the household's important documents.
- **Paper backup loss:** No recovery. The keypair is gone. This is the honest cost of non-custodial identity. A new keypair can be generated; the old one cannot be reconstructed. Any on-chain records previously anchored under the old key remain on-chain, permanently associated with the old address.

**The recovery gap is named, not minimized.** There is no secret recovery mechanism hidden in the Aquifer. Households who lose their paper backup and their device have lost their keypair.

---

### Object 2 — The Zone 1 Wallet Seed (Steward XRPL Wallet)

**What it is:** The XRPL private key held by a steward for anchoring Community Money Machine records on-chain and, in Stage 2 of the decentralization roadmap, for DID-based authentication. This is already partially covered in `xrpl-foundation.md` (archive reference, not in public set) (Layer 3 — The Machine On-Chain Record). This document does not duplicate that foundation; it names the custody constraint clearly.

**Who holds it:** The steward, individually. This is not a household-joint key. It is the steward's individual signing identity for their Aquifer account and machines.

**Generation:**
- Client-side only. The XRPL SDK's `Wallet.generate()` runs in the browser, not on the server.
- The resulting seed (family S...) is shown once to the steward and never transmitted to the Aquifer.
- The public address (`r...`) is stored in the `users` table. The seed is not.

**Storage after generation:**
- Same as Object 1: paper backup primary. The seed is a short alphanumeric string (not a long mnemonic by default in XRPL, though BIP-39 wrapping is possible and preferred for usability).
- The Aquifer stores the public wallet address. Nothing else.
- Existing infrastructure: the `xrpl_wallet_address` column on the `users` table is the correct storage location for the public address.

**Recovery:**
- **Device loss:** Paper backup. No server-side recovery.
- **Death or incapacity:** Same as Object 1 — a social problem with no technical solution inside this system.
- **Seed loss:** The wallet address remains on the XRPL forever. Any on-chain records remain readable and verifiable. The steward cannot sign new transactions or prove DID ownership. A new wallet must be generated; a migration process (anchoring an AccountSet memo from the old address to the new one, if the old key is still available) is the cleanest path forward. If the old key is lost entirely, migration is impossible on-chain. The Aquifer can be updated (new address stored in `users`) but the on-chain provenance trail under the old address is no longer controllable by the steward.

**Scope boundary:** Zone 1 money machine flows, bucket splits, and eave flow records are the domain of `xrpl-foundation.md` (archive reference, not in public set). This document governs the key custody model, not the functional architecture of what those keys sign.

---

### Object 3 — The Arc Steward Account (Username / Password Session Auth)

**What it is:** The steward's login credential for the Aquifer — a username and bcrypt-hashed password stored in the `users` table, with sessions held in memory by `express-session`. This is the current authentication primitive. It is the most centralized of the three objects and the one Stage 2 of the decentralization roadmap replaces with DID-based auth.

**Who holds it:** The steward (the credential) and the Aquifer (the bcrypt hash and active session).

**Threat model difference:** Unlike Objects 1 and 2, this credential is held partially by the server. A database breach exposes bcrypt hashes. A server compromise exposes active sessions. This is the honest cost of username/password auth, named in `decentralization-roadmap.md` (archive reference, not in public set) (Section: "What Is Centralized Today — In-Memory Session Auth").

**Generation:**
- Set by the steward during registration. Password requirements are enforced client-side (UI) and validated server-side.
- The plaintext password never persists anywhere. Only the bcrypt hash is stored.

**Storage:**
- The `users` table holds the bcrypt hash. The plaintext password is never stored.
- Sessions are in-memory only — they do not survive a server restart.

**Recovery:**
- Currently: no self-service password recovery exists. Recovery requires the steward to contact the system administrator, who can update the bcrypt hash directly in the database. This is a known gap — see Named Gaps below.
- Stage 2 migration path: when DID-based auth is implemented, the Arc account password becomes vestigial. The steward's XRPL wallet (Object 2) becomes the authentication primitive. Password recovery becomes irrelevant.

**This object is the one to eliminate over time, not to harden.** The correct long-term answer is that the Arc steward account converges with the Zone 1 XRPL wallet identity. Stage 2 of the decentralization roadmap is that convergence.

---

## The Eave Rule Constraint

The Eave Rule, as stated in `docs/the-gate.md`: *before value flows outward from the household into the network, a visible conscious choice is made.*

Applied to key custody:

**What must never cross which gates:**

| Data | Must not cross | Architecture that enforces it |
|------|---------------|-------------------------------|
| Zone 0 household private key / seed | The household boundary — never reaches the Aquifer API server | Client-side generation; no API endpoint accepts key material |
| Zone 1 steward wallet seed | The browser boundary — never transmitted in any request | Client-side signing; only signed payloads reach the server |
| Zone 1 steward wallet seed | The `users` table — public address only stored | Schema constraint: only `xrpl_wallet_address` (public) is a column |
| Zone 0/1 public wallet addresses | Cross-steward queries — one steward's address must not be visible to another | Per-steward query scoping at the route layer |
| Active Arc sessions | Cross-session leakage | In-memory session store, scoped per session ID |

**The Eave Rule applied to key-material logging:** Any logging infrastructure that captures request bodies, URL parameters, or response payloads must be audited to confirm it cannot intercept key material in transit. The current architecture uses `req.log` via pino — structured logging that does not capture raw request bodies. This is the correct posture. Any future logging change must be audited against this constraint before deployment.

**The gate that must not be crossed:** A Zone 0 household's financial identity (their wallet address, their machine associations, their bucket allocations) must not become visible to Zone 3 pooling infrastructure, Zone 4 market surfaces, or any external reporting system without an explicit, named, steward-initiated Eave Flow decision. Key material is the most sensitive form of identity data. If it crosses a gate it was not meant to cross, the household's ability to control their own financial identity is compromised in a way that cannot be undone.

---

## Threat Model

This model is designed to resist three primary threats:

### Threat 1 — Device Loss

A household loses their phone, laptop, or primary device. Everything stored only on that device is inaccessible.

**What this model does:** Paper backup of the seed/mnemonic is the recovery path. The device holds an ephemeral session (Arc account) and optionally a cached key. The paper backup is the recovery primitive, not the device.

**What this model does not do:** The system cannot know whether the household has made a paper backup. It can instruct them to; it cannot enforce it. A household that does not make a paper backup has no recovery path beyond generating a new keypair.

### Threat 2 — Coercive Access

A household faces seizure, family dispute, domestic coercion, or state compulsion. An adversary attempts to gain control of the household's keys or financial records.

**What this model does:**
- Key material is never on the Aquifer server. A server seizure yields public wallet addresses and bcrypt hashes — not signing keys, not seeds.
- The Aquifer is invite-gated, single-instance, and holds no outbound reporting hooks. There is no API surface that aggregates household financial data for third-party consumption.
- Paper backups are physically controlled by the household. Their location and security are the household's sovereign decision.

**What this model does not do:** If an adversary has physical access to the household's paper backup, the key is compromised. Physical coercion is outside the scope of any cryptographic system. The model names this honestly and does not promise what it cannot deliver.

**The Arc account under coercion:** A steward's Arc session can be revoked by rotating the session secret or deleting the user record. This is a last resort, and the steward must initiate it or coordinate with the system administrator. The current architecture does not support self-service account freeze — that is a named gap.

### Threat 3 — Platform Failure

The Aquifer platform (third-party hosting, the domain, the database) becomes unavailable — through service termination, infrastructure failure, domain seizure, or the operator's decision.

**What this model does:**
- Key material is never on the platform. Households retain their keys regardless of platform status.
- On-chain records (XRPL memos, DID anchors) are independently verifiable on the public ledger — they do not require Aquifer availability to verify.
- Paper backups of seed phrases are platform-independent. The keypair exists regardless of whether the Aquifer is running.

**What this model does not do:** The Aquifer's operational data (machine entries, monthly records, eave flows, kitchen table reports) lives in the Postgres database. Platform failure that destroys the database destroys those records. On-chain anchors survive; the readable Aquifer records do not. Stage 1 and Stage 3 of the decentralization roadmap address this gap. Until those stages are built, this is the honest status.

### Threat 4 — Quantum-Capable Adversary (Migration Planning)

The classical elliptic-curve keypairs described here (secp256k1 and Ed25519) are not known to be broken by current classical computers. A sufficiently capable fault-tolerant quantum computer could threaten their public-key signature security. An air gap protects private-key custody; it does not make a public key resistant to that attack. This signature risk is distinct from quantum risks to key establishment and from hash-based commitments.

**This model does not provide quantum resistance.** The immediate action is an inventory/status review of household and steward keys, their uses, public-key exposure, data lifetimes, and integration dependencies. Any key change is gated on actual support by the relevant ledger, wallet, and client, plus an explicit holder-authorized and independently reviewed plan. Do not treat the old 2027/2028 calendar checkpoints as migration dates or pre-solve this in Zone 0 or Zone 1 code.

NIST IR 8547's general schedule and the earlier U.S. federal high-value-system dates are summarized in `did-rekeying-ceremony.md` (archive reference, not in public set); neither is by itself a household or XRPL migration deadline.

---

## Generation Primitives — Acceptable and Refused

### Acceptable

- `window.crypto.getRandomValues()` — browser native, cryptographically secure. Use this.
- Node.js `crypto.randomBytes()` — acceptable for server-side tooling (offline key generation scripts). Never in a live request handler.
- XRPL SDK `Wallet.generate()` — wraps secure entropy correctly. Acceptable for Zone 1 wallet generation.
- `nostr-tools` `generateSecretKey()` — wraps `crypto.getRandomValues()`. Acceptable for NOSTR keypairs.

### Refused

- `Math.random()` — not cryptographically secure. Must never be used for key generation.
- Any entropy source whose output is transmitted to a server before key generation completes.
- Server-side key generation that returns a private key to the client — the generation must happen where the key will live. A server cannot generate a key for a household and be trusted to have discarded it.
- Pre-generated keys stored in the database, "provisioned" at registration. The server may not hold keys that belong to the household even temporarily.

---

## What Is Already in Place

- XRPL client-side signing is established. The prepare/sign/submit pattern exists in the codebase. Seeds do not reach the server.
- The `xrpl_wallet_address` column exists (not yet on `users` — see gaps below, but the pattern is established).
- The Aquifer Sovereignty doctrine (`docs/aquifer-sovereignty.md`) already names the server-never-touches-the-key constraint.
- The Decentralization Roadmap (`decentralization-roadmap.md` (archive reference, not in public set)) names Stage 2 (DID-based auth) as the path from Object 3 to Object 2 convergence.
- NOSTR system keypair custody is already specified (`nostr-system-npub.md` (archive reference, not in public set)) and follows the same model.

---

## Named Gaps — What Is Not Yet Decided or Built

These gaps are named so downstream tasks know what they can and cannot depend on. Do not design Zone 0 or Zone 1 features that depend on a gap being resolved before the resolution is confirmed here.

**Gap 1 — No Zone 0 household key generation UX exists.** The model is specified here; the ceremony is not built. Any Zone 0 instrument (Goodbye Kit, Earth Kit, household dashboard) that needs to anchor a household identity on the XRPL must wait for this ceremony to be designed and built before requiring it. It can proceed with Object 3 (Arc account) as a temporary identity anchor.

**Gap 2 — No `xrpl_wallet_address` column on the `users` table yet.** Specified in `xrpl-foundation.md` (archive reference, not in public set) as needed; not yet implemented in the schema. Zone 1 XRPL wallet linking is partially available via the machine card UI but the canonical schema column is absent. Any build that reads or writes the steward's wallet address must handle this migration gracefully.

**Gap 3 — No self-service password recovery for Arc accounts.** Stewards who lose their password must contact the administrator. This is acceptable for the current invite-gated single-steward model. It becomes a real problem at scale. The correct resolution is Stage 2 (DID-based auth) — not adding an email-recovery flow that would require the Aquifer to hold more identity information.

**Gap 4 — No self-service account freeze under coercion.** A steward who suspects their account is compromised cannot freeze it without administrator involvement. This is a safety gap for households in dispute situations (the explicit threat model above). Named; not yet resolved.

**Gap 5 — No Threshold App / Goodbye Kit key handling specified.** Those instruments may generate their own keypairs (a lifecycle voyage DID, a Goodbye Kit anchor address). Their custody model is out of scope here — they are separate instruments that should reference this document and define their own model when their key architecture is specified. They may use Object 1 (household identity key) as their anchor rather than generating a new keypair; that decision belongs in their own doctrine.

**Gap 6 — No multi-guardian key recovery for household keys.** Shamir's Secret Sharing or threshold signature schemes (e.g., 2-of-3 trusted persons can reconstruct the key) are not specified here. They are a known improvement over single-paper-backup for households where death or incapacity is a realistic scenario. This gap is named; the resolution is deferred. For now, the model is: paper backup only. Households should understand this limitation before committing significant identity anchoring to a household key.

---

## Cross-References

- `docs/aquifer-sovereignty.md` — the substrate doctrine; client-side key custody as direct expression of the NAP
- `decentralization-roadmap.md` (archive reference, not in public set) — the staged path; Stage 1 (client-side encryption) and Stage 2 (DID-based auth) build directly on this model
- `xrpl-foundation.md` (archive reference, not in public set) — the builder's blueprint for XRPL/DID layers; Object 2 lives in Layer 3 of that architecture
- `docs/the-gate.md` — the Eave Rule; the gate constraint that key material must not cross
- `the-founding-drift-did.md` (archive reference, not in public set) — the strongest existing example of air-gap custody (offline, no system holds the key); the anonymity model for Object 1 at its strictest
- `nostr-system-npub.md` (archive reference, not in public set) — the NOSTR system keypair doc; same custody discipline, server-accessible variant (contrast with household-held keys)
- `zone3-vc-schema.md` (archive reference, not in public set) — VC issuance uses the system XRPL wallet (not household keys); demonstrates the distinction between system-held and steward-held signing identity

---

*Filed: July 2026. Decision document only — no code, schema, or Stripe change. This document is the prerequisite for any Zone 0 key generation ceremony, any Zone 0 household identity anchoring, and any Zone 1 wallet onboarding UX. Read it before any of those builds begin. When a gap above is resolved, update this document to mark it resolved and link the build or doc that closes it.*
