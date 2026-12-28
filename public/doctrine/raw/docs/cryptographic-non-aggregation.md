# Cryptographic Non-Aggregation — Technical Architecture

*Headwaters / Bright Side — August 2026*

---

## The problem this solves

Contract language alone does not prevent aggregation.

The Sovereign Core Trajectory names enterprise anchor licences with insurers as a Year 2 revenue target. Insurers are actuarial by design — their business model requires predicting and pricing behavioural risk from population data. "No aggregate visibility" as a contract term does not survive contact with available data and misaligned incentive. This is The Circle thesis applied to care infrastructure: once the data and the misaligned incentive exist in the same room, aggregation becomes mathematically inevitable regardless of the policy language in the licence agreement.

This document describes the technical mechanism that makes "no aggregate visibility" a cryptographic fact, not a contract term.

---

## The scheme: AES-256-GCM per-member row-level encryption

### Key generation and ownership

When a Bright Side Memory Profile (PMC) is issued via `POST /gatehouse/bright-side/issue-pmc`:

1. The server generates a **256-bit member key** using a cryptographically secure RNG (`crypto.randomBytes(32)`).
2. The member key is **returned to the issuing caller once**, in the `memberKey` field of the 201 response.
3. The member key is **never stored server-side** — not in the database, not in logs, not in environment variables.
4. The issuing caller (the care facility or resident keeper) is responsible for distributing the member key to the resident or their designated keeper.

The caller receives the key as a base64url string. The server stores only a 16-character public fingerprint (`SHA-256(key)[:16] hex`), used to verify that the correct key is being supplied at read time — the fingerprint carries no information about the key or the plaintext.

### What the server stores

For every encrypted PMC the database holds:

| Column | Content |
|---|---|
| `claim_data` | Sentinel: `{"encrypted":true}` |
| `raw_credential` | Sentinel: `{"encrypted":true}` |
| `encrypted_claim_data` | AES-256-GCM ciphertext of `claim_data` JSON (base64url) |
| `encrypted_raw_credential` | AES-256-GCM ciphertext of `raw_credential` JSON (base64url) |
| `claim_data_nonce` | 96-bit random AES-GCM nonce (base64url) |
| `raw_credential_nonce` | 96-bit random AES-GCM nonce (base64url) |
| `member_key_id` | SHA-256(key)[:16] hex — public fingerprint only |

Every row uses a **distinct randomly generated key and nonce**. There is no shared key, no key hierarchy, and no key escrow at the server.

### Encryption algorithm

**AES-256-GCM** with a 128-bit authentication tag.

- Key: 256 bits, uniformly random, per-member, per-credential
- Nonce: 96 bits, uniformly random, per-encryption operation
- Auth tag: 128 bits, appended to ciphertext before base64url encoding
- Plaintext encoding: UTF-8 JSON string of the claim object

AES-256-GCM provides both confidentiality and authenticity. A ciphertext that has been tampered with will fail authentication and the decryption call will throw — the server will not return corrupt or partially-modified data.

### Reading claim data

`GET /gatehouse/bright-side/pmc/:subjectAlias` checks for the `X-Member-Key` header:

- **Key supplied, fingerprint matches**: server decrypts and returns plaintext claim data. Access-tier filtering (standard vs. hospice/full) is applied to the plaintext before it leaves the server.
- **Key supplied, fingerprint does not match**: 401 — wrong key for this credential; no data returned.
- **Key not supplied**: the encrypted sentinel `{"encrypted":true}` is returned in `claimData`. The response body also includes `encryption.memberKeyId` and a note explaining that the member key is required.

### Why aggregation is cryptographically impossible

Without per-member key cooperation:

1. **A DB admin** with unrestricted `SELECT *` access sees only opaque ciphertext blobs and the sentinel `{"encrypted":true}` in the plaintext columns. A `GROUP BY`, `AVG`, `COUNT`, or any aggregate SQL query runs against ciphertext — the results are cryptographic noise.

2. **An integration-key holder** who can call any API route receives only the encrypted sentinel in `claimData` unless they supply the member key for each specific PMC. They have no way to construct a cross-member aggregate.

3. **The server itself** cannot produce a cross-member aggregate. No server-side code path decrypts more than one member's data per request. The decryption function (`decryptForMember`) is single-key, single-credential: it requires the member's key as a parameter and returns plaintext only for the credential that key was issued for.

4. **Key correlation attacks** are blocked by the fingerprint-only storage: the 16-char fingerprint is information-theoretically insufficient to reconstruct the 256-bit key. There is no server-held value from which the key can be derived.

The non-aggregation guarantee is enforced by the laws of cryptography, not by the terms of a licence agreement.

---

## What this does NOT protect

This scheme closes the cross-member aggregation seam. It is not a general-purpose end-to-end encryption system. Two important limits:

1. **The issuing facility can read their own residents' data** when they hold the member keys. The scheme prevents the facility (or anyone with DB access) from reading *other facilities' residents' data* or constructing cross-member population analytics. A care facility that holds all its residents' keys can still read all of its own residents' plaintext — which is expected and required for care continuity.

2. **Metadata fields are not encrypted**: `bright_side_resident_alias`, `consent_granted_at`, `consent_version`, `issued_at`, `expires_at`, `subject_did`, and `issuer_did` are stored in plaintext. These fields are deliberately non-PHI (pseudonymous alias only, no legal name, no date of birth, no diagnosis), but they do reveal that a PMC exists for an alias and when it was issued. This is an acceptable residual exposure given the data minimisation design of the Bright Side schema.

For stronger protections (including thought deposit client-side encryption), see `threat-model-federation-surfaces.md` (archive reference, not in public set) item #1.

---

## Enterprise partner guidance

### For co-operative and aligned-member anchors

Co-operative anchors — member-owned financial co-ops, community development organizations, housing co-ops — have interests structurally aligned with the member. They benefit when individual members thrive, not when members are scored, priced, or risk-stratified. These are the preferred enterprise anchor class.

For co-operative anchors, the cryptographic non-aggregation layer is a feature, not a constraint: it means the anchor organisation cannot accidentally or intentionally surface population data in ways that harm their own members. The data model enforces their own values at the infrastructure level.

### For actuarial counterparties (insurers, risk-pricing firms)

The cryptographic architecture means the following is true, regardless of what any contract says:

- The api-server **cannot produce a cross-member aggregate** in response to any API call, even from an authenticated integration-key holder.
- A DB admin with full read access **cannot extract usable behavioural data** across members without per-member key cooperation from each resident or their keeper.
- A legal process that compels the server operator to produce aggregate data across members **physically cannot be fulfilled** — there is no server-side key material from which the plaintext can be reconstructed.

The consequence: a prospective insurer anchor who needs population-level behavioural data to operate their business model cannot get it from this system. This is by design, not by oversight. The non-negotiable partner filter (`sovereign-core-trajectory.md` (archive reference, not in public set)) identifies actuarial aggregation as a disqualifying requirement. An insurer anchor that accepts the filter is an insurer that has agreed to operate in a context where their normal data access patterns do not apply — and the cryptographic layer makes that agreement structurally binding, not merely contractual.

### Verification

An enterprise partner's technical team can verify the non-aggregation guarantee by:

1. Requesting DB read access and confirming that `claim_data` and `raw_credential` contain only `{"encrypted":true}` for all PMC rows.
2. Attempting to call `GET /gatehouse/bright-side/pmc/:alias` without an `X-Member-Key` header and confirming that only the sentinel is returned.
3. Inspecting the `pmc-encryption.ts` source to confirm that no server-side code path holds or stores the member key after the 201 response is sent.
4. Reviewing the XRPL anchor transactions to confirm that the `member_key_id` fingerprint stored on-chain matches the fingerprint in the DB — and that it cannot be reversed to the key.

---

## Relationship to other hardening items

| Item | Doc | Status |
|---|---|---|
| Client-side encryption for thought deposits | `threat-model-federation-surfaces.md` (archive reference, not in public set) #1 | Open |
| **Cryptographic non-aggregation from misaligned counterparties** | **This document** | **Addressed** |
| Federation node attestation + mandatory offboarding | `federation-node-attestation.md` (archive reference, not in public set) | Addressed |
| Keeper-grant survivability window | `threat-model-federation-surfaces.md` (archive reference, not in public set) #4 | Open |
| Hereditary grant use-verification primitive | `threat-model-federation-surfaces.md` (archive reference, not in public set) #5 | Open |
| Collective gathering threat model | `threat-model-federation-surfaces.md` (archive reference, not in public set) #6 | Open |

---

*Related: `sovereign-core-trajectory.md` (archive reference, not in public set) · `threat-model-federation-surfaces.md` (archive reference, not in public set) · `artifacts/api-server/src/lib/pmc-encryption.ts` · `artifacts/api-server/src/routes/gatehouse-bright-side.ts`*
