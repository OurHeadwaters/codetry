# Bitcoin Quantum Handoff — Pursuit Doctrine

> **Status:** Proposed doctrine for research and design. This is not a Bitcoin
> Improvement Proposal, a cryptographic construction, or a claim that Bitcoin
> currently supports post-quantum spending.

## Purpose

This doctrine frames the work around Bitcoin's future cryptographic transition.
Its subject is not which network has the strongest claim to be quantum-safe.
Its subject is how a Bitcoin holder could move from a legacy spending condition
to a future network-accepted post-quantum condition without surrendering
self-custody or losing an independently checkable account of the transition.

The work concerns **continuity around a cryptographic change**: custody,
authorization, provenance, migration, recovery limits, and evidence. It does
not propose a new signature scheme, proof system, or Bitcoin consensus rule.
Only Bitcoin's adopted rules determine which transactions spend Bitcoin.

There are two separate Bitcoin roles in this work:

1. **Bitcoin as an external time anchor today:** an independently verifiable
   timestamp for a digest representing selected source records.
2. **Bitcoin as a network that may later change its spending rules:** a future
   post-quantum handoff for Bitcoin UTXOs, if and when Bitcoin adopts suitable
   spending conditions.

The first role is not the second. Anchoring a record to Bitcoin does not make
Bitcoin's current signatures post-quantum, and it does not migrate or protect
the coins in an anchored wallet.

## Central doctrine

**A quantum handoff is a holder-authorized, protocol-valid change in the
cryptographic authority used to spend Bitcoin, accompanied by a limited and
auditable record of that change.**

The handoff must not turn a wallet provider, identity service, researcher,
guardian, or continuity record into the authority over a holder's coins.
Continuity evidence can help explain what happened; it cannot create spending
authority that Bitcoin's active consensus rules do not recognize.

Bitcoin is the primary design context. Existing XRPL work is prior experience
with key rotation, self-custody, and continuity records. It is not a Bitcoin
implementation, and XRPL account procedures must not be treated as Bitcoin
account or UTXO procedures.

## What “handoff” means in Bitcoin

Bitcoin represents spendable value as unspent transaction outputs (UTXOs), not
as accounts in the XRPL sense. A future handoff would therefore concern the
spending conditions on particular outputs and the new outputs created by a
valid Bitcoin transaction.

This doctrine uses **handoff** for the relationship between:

1. the old output and the spending authority recognized for it;
2. the holder's decision to migrate, where that decision can still be
   authenticated under trustworthy rules;
3. the transaction accepted under Bitcoin's active consensus rules; and
4. the successor outputs and their new spending conditions.

A sidecar receipt may document these relationships. It cannot make an invalid
transaction valid, prove a person's legal identity, or settle a dispute that
the underlying cryptography and protocol cannot settle.

## The present-day timechain and Bitcoin anchor

The integrated Codetry briefing proposes a local, append-only timechain as the
operational record and Bitcoin as an external clock for selected commitments.
This is a continuity design, not a Bitcoin wallet protocol. Its project
integration and runtime guarantees must be verified separately; this doctrine
does not claim they are deployed.

The source record remains primary. A model may reason over a retrieved subset
and return an attributed interpretation, but it must not become the source of
truth, mutate earlier records, or silently promote its interpretation into the
chain.

The proposed flow is:

1. Keep the source record locally, with provenance and its evidence status.
   A later interpretation or correction links to the earlier record rather
   than replacing it.
2. Use the optional PoQ source gate to help decide whether a candidate record
   should be committed, lightly logged, quarantined, or reviewed. Scores and
   automated verdicts are triage inputs, not truth, ownership, consent, or
   authority to spend Bitcoin. Human review remains necessary for
   high-consequence decisions.
3. Hash selected material locally, using a privacy nonce where appropriate.
   Batch digests into a Merkle root rather than publishing each record.
4. Use OpenTimestamps or another independently reviewable Bitcoin timestamp
   method to anchor the root. Retain the source data, nonce, record metadata,
   and upgraded proof with the holder's export.
5. Verify the proof against Bitcoin block data independently. Once the
   timestamp proof is upgraded, verification should not depend on the
   timestamping calendar that helped create it.

This can support evidence that a particular digest existed no later than an
approximate Bitcoin block time. It does **not** establish authorship, truth,
quality, intent, consent, ownership, exclusive key control, or that the
underlying record has not changed since it was committed. A local hash chain
can make later alteration detectable relative to a preserved checkpoint; it
does not make unanchored local storage immutable.

Any local Ed25519 signatures remain classical signatures. A Bitcoin timestamp
does not upgrade them to post-quantum signatures or prove who controlled a key
when the record was made. The hash anchor can preserve a time-bounded
commitment; the signing, identity, and future verification claims must be
evaluated separately under their own cryptographic assumptions.

Use this present-day anchor for selected continuity events—such as a source
manifest, key-event record, DID document version, or migration-receipt
commitment—only when the holder has chosen that purpose. It does not establish
that a Bitcoin UTXO was validly migrated. That remains a separate transaction
and consensus question.

## Non-negotiable invariants

### 1. The holder retains key custody

- Root secrets are generated and retained by the holder's wallet or another
  holder-controlled process.
- A migration service must not ask for a seed phrase, private key, or remote
  signing authority.
- A service may prepare unsigned data or verify public transaction data, but
  the holder's wallet presents and authorizes the spend.

### 2. Consensus authority stays with Bitcoin

- The active Bitcoin rules determine whether a spend is valid.
- A Headwaters, Codetry, identity, or provenance record is not a second
  consensus layer and cannot override Bitcoin's result.
- The continuity layer must name the exact network and ruleset it observed.

### 3. A key is not a whole identity

Control of a key can support a narrowly stated claim of control under a
specified cryptographic scheme and at a specified time. It does not alone prove
legal ownership, beneficial ownership, consent from every interested party,
or that the same person controls a successor key.

The handoff record must distinguish key control, transaction authorization,
identity, and any legal or organizational authority rather than silently
equating them.

### 4. Preserve the source; append the transition

- Keep the old outpoint, transaction, and relevant script or spending
  conditions as the source record.
- Add the migration transaction and successor outpoints as a new event.
- Corrections, disputes, and incomplete migrations remain visible; they do
  not rewrite the earlier record.
- A holder can export the record and use Bitcoin without adopting this
  continuity layer.

### 5. Make claims no stronger than their evidence

Every handoff statement names what supports it. For example:

- a transaction identifier identifies a transaction; it does not prove why it
  was made;
- a valid signature is evidence under a named scheme and threat model; it does
  not establish personal identity;
- a confirmation establishes inclusion under the observed chain state; it
  does not make the transaction irreversible in every operational sense;
- a hash commitment can bind data to a digest; it is not a signature, proof of
  key control, or proof that the committed interpretation is true.
- a Bitcoin timestamp proof can support prior existence of a digest; it does
  not prove authorship, consent, ownership, the truth of its content, or
  post-quantum security.

“Quantum-safe” must not be used as a blanket label. State the algorithm, proof
system, parameters, implementation, network activation status, and review
status that support any security claim.

### 6. No invented recovery authority

If an old key is lost, already compromised, or no longer safely proves
authorization, a social identity check, hash, receipt, or newly created
zero-knowledge proof cannot by itself recover the coins.

Recovery is possible only where a valid, pre-established mechanism is
recognized by the applicable Bitcoin rules or by a holder-authorized
arrangement that remains cryptographically trustworthy. If no such mechanism
exists, the state is **unresolved**; the continuity layer must not invent an
owner or imply that a migration can be completed.

### 7. No silent downgrade or false completion

The design must make explicit which old and new algorithms are in use, whether
the new spending condition is accepted by the network, and whether a transition
is prepared, signed, broadcast, confirmed, or independently verified. A failed,
partial, or unconfirmed move must never be displayed as a completed quantum
handoff.

### 8. Privacy is scoped to the evidence needed

Bitcoin transactions are public. The continuity layer must not add identity,
family, organizational, or custody metadata to public transaction data unless
the holder has chosen that disclosure for a named purpose. Prefer a
holder-controlled receipt and disclose only the fields needed by a verifier.

### 9. Zero knowledge is a proof method, not a security guarantee

A zero-knowledge proof may establish only its precisely stated proposition,
under the assumptions of its particular construction. “ZK” alone does not mean
post-quantum secure, does not establish a person's identity, and does not
restore a compromised signing key. Any proposed proof system needs an
independent cryptographic review and an explicit statement of its assumptions.

### 10. Migration tradeoffs remain visible

Some holders may be unable or unwilling to migrate. A proposal must state
whether legacy outputs remain spendable, become more exposed, or could be
restricted by a future consensus change. No doctrine, wallet, or service may
promise that every output can be recovered or migrated.

## The handoff boundary

The system is divided into responsibilities:

| Layer | Responsibility | Must not claim |
|---|---|---|
| Bitcoin consensus | Define accepted transactions and spending conditions | That an off-chain receipt changes consensus |
| Local timechain | Preserve source records and append linked observations, responses, and corrections | That local storage is independently immutable or that its signatures are post-quantum |
| Bitcoin timestamp anchor | Commit a selected digest to an independently verifiable chain position | That the digest proves authorship, ownership, truth, or a valid UTXO migration |
| PoQ source gate | Triage candidate records for retention or review | That a score establishes truth, grants consent, or authorizes a spend |
| Holder wallet | Protect keys, present the transaction, and obtain authorization | That a provider's preparation is the holder's consent |
| Continuity record | Preserve source references, stated purpose, evidence, status, and corrections | That provenance proves identity, intent, or legal ownership |
| Optional proof system | Prove a narrowly defined statement under named assumptions | That “zero knowledge” automatically means quantum-safe |
| Human or legal process | Resolve authority questions outside the protocol's guarantees | That social review can manufacture cryptographic spending authority |

Each boundary should identify origin, custody, purpose, scope, decision,
provenance, reversibility, contestability, and exit. These are continuity
requirements, not new Bitcoin consensus fields.

## Evidence and decision labels

Public claims and project artifacts use these labels distinctly:

- **Current:** active Bitcoin behavior or an implemented project capability.
- **Implemented in repository:** code is present; this does not establish a live deployment or successful end-to-end operation.
- **Proposed:** a draft protocol change, design, or unapproved feature.
- **Tested:** exercised in a named test environment with recorded results.
- **Independently reviewed:** assessed by reviewers who did not author the
  implementation or claim.
- **Deployed:** active on the named Bitcoin network and usable by holders.
- **Unresolved:** evidence or authority is insufficient to make the claim.

A draft, testnet demonstration, code archive, hash, or published roadmap does
not become a deployed Bitcoin capability merely because it exists.

## Current migration evidence and project status (December 3, 2026)

NIST's final IR 8547 describes the general transition schedule: specified
quantum-vulnerable public-key algorithms are deprecated after 2030 and
disallowed under NIST standards and guidelines after 2035. U.S. Executive Order
14412 separately sets deadlines for federal high-value assets and high-impact
systems, excluding National Security Systems: post-quantum key establishment
by December 31, 2030, and post-quantum digital signatures by December 31,
2031. These are not blanket deadlines for Bitcoin, Canadian institutions, or
every organization. They are a reason to inventory real cryptographic uses
and dependencies now.

The functions must not be conflated:

- **Key establishment:** establishes shared secret material for later
  encryption. NIST FIPS 203 standardizes ML-KEM for this purpose; it is not a
  transaction-signature algorithm.
- **Digital signatures:** authenticate a signed message under the assumptions
  of the signature scheme. NIST FIPS 204 standardizes ML-DSA; a signature does
  not encrypt traffic or create identity beyond its key and context.
- **Hashes and commitments:** bind selected bytes to a digest and can make a
  later change detectable when the trusted digest is preserved. They do not
  prove authorship, consent, truth, or when the data existed without a
  separately verifiable time source.
- **Provenance and continuity:** record source, custody, purpose, decisions,
  and transition evidence. Those records do not replace cryptographic
  authorization or Bitcoin consensus.

Recent findings are separate lines of evidence. Google's resource-estimate
paper analyzes Shor circuits for elliptic-curve cryptography. The later
ECDSA.Fail open-autoresearch paper describes human and AI-agent optimization
of a secp256k1 point-addition circuit used as a component in Shor's algorithm.
Its benchmark is not a full demonstrated key-recovery attack on a real
cryptographically relevant quantum computer. Separately, Anthropic reported
that its AI models contributed theoretical quantum algorithms for certain
structured-lattice problems relevant to ML-KEM and ML-DSA. Anthropic's
research release says these algorithms are asymptotic and not practical for
current standardized parameter sets. The Cryptography Incident Review Group's
November 30 assessment says the reported algorithm remains far from
compromising current standardized parameter sets and recommends continuing
PQC migration. No practical break of those standards was verified in the
sources reviewed for this doctrine.

| Capability or claim | Status | Boundary |
|---|---|---|
| Bitcoin's current spending rules | **Current** | Existing consensus rules govern valid spends; no post-quantum spending condition is claimed. |
| BIP 361 and other PQ transition proposals | **Proposed / draft** | Not adopted Bitcoin consensus rules. Recheck the proposal's status before relying on it. |
| Bitcoin holder-continuity envelope in this doctrine | **Proposed** | Research/design only; not a Bitcoin wallet, consensus change, or PQ spending path. |
| Headwaters PQ signatures or PQ key establishment | **Unresolved / not implemented or tested in this review** | No project capability in these categories is claimed. |
| XRPL selected `pqc_commit` memo fields | **Implemented in repository** | A SHA3-256 digest in selected code paths, not a PQ signature or security upgrade. |
| XRPL `pqc_commit` end-to-end network test | **Unresolved in this review** | No dedicated testnet roundtrip result was established here. |
| XRPL ML-DSA support | **Proposed / feasibility-stage** | Listed in the XRP Ledger Foundation 2027 roadmap; no adopted amendment or live mainnet support was verified. |
| NOSTR PQ signing/authentication | **Unresolved** | No standardized, deployed path for this project was verified. |

The immediate project action is an inventory/status review: signature versus
key-establishment usage, public-key exposure, data and key lifetimes, custody,
protocol dependencies, and migration constraints. Do not begin a protocol-
dependent key change until the relevant network and clients actually support
it and an independently reviewed, holder-authorized procedure exists.

**Primary and technical sources:** [NIST IR 8547](https://csrc.nist.gov/pubs/ir/8547/final);
[Executive Order 14412](https://www.federalregister.gov/d/2026-12909);
[FIPS 203 / ML-KEM](https://csrc.nist.gov/pubs/fips/203/final);
[FIPS 204 / ML-DSA](https://csrc.nist.gov/pubs/fips/204/final);
[Google Quantum AI resource estimates](https://arxiv.org/abs/2603.28846);
[ECDSA.Fail](https://arxiv.org/abs/2609.09582);
[Anthropic lattice research](https://github.com/anthropics/formal-math/tree/main/lattices);
[CIRG assessment](https://cirg.org/statements/1/);
[XRP Ledger Foundation 2027 roadmap](https://pages.xrpl.foundation/protocol-roadmap/research/quantum);
[BIP 361 draft](https://github.com/bitcoin/bips/blob/master/bip-0361.mediawiki);
[Bitcoin Optech quantum-resistance overview](https://bitcoinops.org/en/topics/quantum-resistance/).

The Riemann work supplies an epistemic discipline, not a cryptographic
argument: symmetry does not establish the separate nonvanishing claim, just as
a migration receipt does not establish a separate claim of ownership or
post-quantum security. Keep the premise, inference, evidence, and open question
visible together.

## Pursuit sequence

1. **Translate the threat model to Bitcoin.** Inventory UTXO exposure,
   signature and script assumptions, wallet behavior, and the practical
   consequences of a future consensus change. Do not copy XRPL account
   categories into the Bitcoin model.
2. **Track Bitcoin-native proposals.** Record the status, scope, and
   dependencies of relevant BIPs and implementation work. Treat drafts as
   proposals until adopted and deployed.
3. **Separate record anchoring from coin migration.** Define which local
   continuity records merit a Bitcoin timestamp anchor, what is disclosed, and
   how the holder independently verifies and exports the proof. Do not present
   an anchor as a spend or ownership proof.
4. **Specify the migration continuity envelope.** Define the minimum
   holder-controlled record linking source outpoints, authorized transactions,
   successor outpoints, evidence status, and corrections. Do not place
   unnecessary identity data on-chain.
5. **Prototype only with synthetic keys and non-production networks.** A
   simulator or regtest exercise can test state transitions, interrupted
   migrations, retries, replay, and receipt verification. It cannot validate
   a proposed cryptographic primitive.
6. **Use a post-quantum scheme only when Bitcoin supports it.** The wallet and
   continuity layer must follow the adopted protocol and standard; they do not
   select or introduce a signature scheme on Bitcoin's behalf.
7. **Require independent review before real-funds use.** Review must cover the
   cryptography, wallet implementation, consensus compatibility, privacy,
   migration failure modes, and recovery claims.
8. **Rehearse with willing users before broad migration.** Test holder
   understanding, custody, fees, interruption recovery, and the consequences
   for outputs that remain unmigrated. Report adverse and unresolved outcomes.

## Questions the work should answer

- Which exact Bitcoin proposal or adopted rule is the handoff designed for?
- What does the wallet prove to the holder before signing, and what can an
  independent verifier prove afterward?
- Which old outputs have public keys exposed, and what does the protocol
  actually permit their holders to do?
- If the old signature becomes forgeable, what pre-existing evidence still
  distinguishes the holder from an attacker?
- What happens to lost, inaccessible, contested, or intentionally unmigrated
  outputs?
- Can a holder refuse the continuity service and still use the underlying
  Bitcoin network?
- What information is published, what remains local, and what is revealed by a
  proof?
- Which claims are current, proposed, tested, independently reviewed, deployed,
  or unresolved?

## Scope boundary

This doctrine does not claim that the Riemann Hypothesis affects Bitcoin's
signature security. It does not claim that Bitcoin has adopted post-quantum
signatures, that a zero-knowledge migration proof is available, or that the
existing XRPL key-rotation and anchoring code works with Bitcoin.

The existing Quantum-Safe Identity Continuity brief
and DID re-keying ceremony are prior work to learn
from. They are not Bitcoin specifications. Any Bitcoin adaptation must be
designed against Bitcoin's UTXO model, adopted protocol rules, wallet practices,
and independent cryptographic review.
