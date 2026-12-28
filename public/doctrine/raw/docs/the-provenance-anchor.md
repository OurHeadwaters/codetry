# The Provenance Anchor

*Steward Provenance Anchor — a personal-scale extension of the Doctrine Anchor (`technical-conventions.md` (archive reference, not in public set), Task #3130). Read this before touching `artifacts/api-server/src/lib/merkle.ts`, `doctrine-anchor.ts`, or `artifacts/arc/src/pages/provenance/`.*

## What it is

Any steward can fingerprint their own creation — a song draft, a piece of writing, a design file, a photo — entirely inside their own browser, and have that fingerprint woven into Headwaters' existing daily XRPL mainnet anchor. The content itself never leaves the steward's device: only a SHA-256 hash (a 64-character fingerprint that cannot be reversed back into the original content) is submitted.

This is a small, personal instance of the same Doctrine Anchor doctrine that keeps `docs/` honest — one steward's creative provenance riding alongside the whole corpus's daily proof-of-integrity, in the same transaction, for the same cost.

## How the batching works

The Doctrine Anchor already runs once a day and writes one row to `doctrine_anchor_log`. Steward Provenance Anchor submissions queue up (`steward_provenance_submissions`, status `pending`) throughout the day and are folded into that same run:

1. Leaf 0 of the day's Merkle tree is always the doctrine corpus root hash (Task #3130) — this preserves single-leaf backward compatibility: on a day with zero steward submissions, `combinedMerkleRoot === doctrineRootHash`, exactly as before this feature existed.
2. Every pending submission's content hash becomes a subsequent leaf.
3. The Merkle root of that combined tree — the `combinedMerkleRoot` — is the value actually anchored on XRPL mainnet that day, memoed alongside the existing doctrine fields.
4. On anchor success, every submission included is updated to `anchored`, stamped with its leaf index, its Merkle proof path, and a pointer to the anchor log row. On failure the submissions are left `pending` for the next run — nothing is marked anchored without a confirmed on-chain transaction.

## What a steward gets

A **Provenance Certificate** (built from the shared Print Suite primitives, `artifacts/arc/src/suite/lib/print.tsx`) showing: the label they gave it, the content hash, when it was hashed on their device, when it was anchored, the day's combined Merkle root, the XRPL transaction id and ledger index, an explorer link, and their specific Merkle proof path.

The proof path is what makes verification independent of Headwaters ever being online again: anyone can re-hash the original content locally, walk the proof steps by hand (or with any generic Merkle-proof tool), arrive at the combined root, and check that root against the public XRPL ledger themselves. The certificate says this explicitly, alongside a plain-language legal disclaimer: this proves *prior existence of a fingerprint at a timestamp*, not authorship, ownership, or originality, and is not legal advice.

## What is deliberately NOT stored

- The raw content a steward hashes is never transmitted to or stored by the server — only the 64-character hex SHA-256 hash.
- No file uploads, no object storage, no server-side hashing. All hashing happens client-side via the Web Crypto API.

## Guardrails

- Steward-only: submission, history, and certificate routes all sit behind `requireAuth`; a steward can only see and certify their own submissions.
- The anchor batching logic lives entirely in the existing Doctrine Anchor pipeline (`runDoctrineAnchor()`) — there is no separate cron job or wallet for this feature, keeping it at zero marginal XRPL transaction cost per batch.

## Optional continuity witnesses (a separate proof contract)

Continuity witnesses are not the creative-provenance batching system above.
Private continuity, consent, and acceptance never require a wallet or public anchor.
New continuity preparations use `continuity-anchor/v2`. Their sole public JSON
envelope is `{ "v": 2, "type": "headwaters/continuity-anchor", "commitment": "<hex>" }`.
The commitment is SHA-256 over UTF-8 `headwaters/continuity-proof/commitment/v2`,
a NUL byte, and canonical JSON in this field order: `v`, `nonce`, `ownerId`,
`resourceType`, `resourceId`, `resourceHash`, `lifecycleState`. The nonce is 32
cryptographically random bytes, hex-encoded; new preparations are independent.
An opening verifies by reproducing that digest. It proves historical binding,
not authorship, legal authority, truth, or current consent.

The server derives lifecycle and hash from the source-owner-authorized resource.
It serializes preparation per owner/idempotency key. Matching retries return the
same commitment and unsigned transaction; changed resource/hash/state/account or
legacy-key reuse is rejected. Expired unsigned transactions require explicit new
preparation, never silent replacement. Federation recipients cannot publish the
source owner's mapping as though they owned it.

Private openings and mappings are AES-256-GCM encrypted together with fresh
12-byte IVs and authenticated owner/key/account context, using the distinct
`headwaters/continuity-proof/custody/v2` scrypt domain. Configure the dedicated
`CONTINUITY_PROOF_ENCRYPTION_SECRET` (at least 32 characters of high-entropy secret
material) through workspace secrets. There is no care-member, session-key or
Digital Village fallback. Missing/incorrect keys fail closed. Preserve this key
with encrypted backups; key loss is not recoverable from the public commitment.
This is server-held at-rest protection, **not end-to-end encryption**.

The owner may explicitly acknowledge and download the opening from the private
POST export endpoint; no public URL is issued. Ordinary lists omit the opening,
nonce and deterministic resource hash. Save exports privately: anyone receiving
one can verify and learn its resource mapping. Losing both an export and server
custody/key leaves a ledger transaction visible, but prevents independent opening
verification against the private resource.

Public witnessing requires acknowledgement before preparation and signing.
Wallet accounts, fees, transaction timing and network metadata remain public;
other XRPL activity and amounts remain transparent and may correlate a wallet.
The screen supports an exact unsigned JSON download, external client signing,
then signed-blob validation/submission. It never requests seeds. The server
decodes the blob, verifies the signature against the account's master key (this
path does not support regular keys or multisign), and rejects extra fields, account changes, network changes,
fee/sequence changes, altered/additional memos, transfers or account-setting
operations before submission. Current ownership, wallet and resource state are
rechecked; settlement account, memo, validation and ledger index are checked too.

Historical v1 witnesses retain canonical verification and an explicit warning:
they disclosed resource type/ID/hash/lifecycle and protocol version. Ledger history
cannot be erased. Unsubmitted v1 preparations cannot be published through this
service: explicitly prepare v2 with a new key. All owner read/list/verify/replay
paths refresh current reliance (including expiry and revocation). A valid
historical witness never makes a revoked, contested, missing or expired resource
currently authoritative.
