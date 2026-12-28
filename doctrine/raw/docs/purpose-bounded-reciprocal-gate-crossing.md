# Purpose-Bounded Reciprocal Gate Crossing

**Status:** SHELVED DOCTRINE — NOT A RELEASED PRODUCT CAPABILITY  
**Working implementation name:** Private Signal v2  
**Prepared:** September 2026  
**Product boundary:** The released Codetry Signal Builder remains a one-way, person-authored communication aid. This doctrine must not be described as live until every reactivation gate in this document is independently cleared.

## 1. Purpose

Purpose-Bounded Reciprocal Gate Crossing describes how two parties could exchange recipient-confidential Codetry signals without surrendering authorship, meaning sovereignty, refusal, or control to a platform.

The method is intended to preserve:

- the untouched source;
- the sender's chosen communicable proposal;
- the declared purpose and audience;
- unknown and unresolved material;
- recipient-controlled acceptance;
- a reply as a new sovereign signal;
- privacy without automatic isolation;
- refusal without punishment or loss of access.

It is not a truth machine, identity oracle, spiritual authority, diagnosis system, trust score, or guarantee of safety.

## 2. Why it is shelved

Encryption can protect vulnerable communication, but it can also conceal coercion. A technically valid encrypted envelope does not establish that its sender is honest, safe, human, conscious, known to the recipient, or entitled to a response.

The two-way capability was removed from the shipped Signal Builder because a broader release requires more than correct cryptography. It requires:

- independent review of the deployed browser application;
- a browser-safe local Ethos extraction;
- coercion and boundary-pressure observations that remain advisory;
- hardened content-security and dependency boundaries;
- key-loss and metadata guidance;
- controlled human pilots;
- incident and vulnerability-response procedures;
- evidence that users understand what encryption does and does not prove.

Until those conditions are met, the safest release is the one-way Signal Builder that helps a person make connective tissue visible and leaves delivery under that person's control.

## 3. Governing distinctions

### 3.1 Confidentiality is not identity

Encryption to a recipient capability can establish that:

- the envelope was constructed for that capability key;
- authenticated contents were not altered after encryption;
- a holder of the matching private key can open it.

It does not establish:

- a sender's real-world identity;
- a recipient's real-world identity;
- consciousness, agency, or supernatural origin;
- honesty, truth, goodness, agreement, or shared meaning;
- safety of requested actions;
- legitimacy of claimed authority.

Unknown origin must remain labelled **unknown** unless independently established.

### 3.2 Opening is not acceptance

Decryption means only that the recipient's browser opened the envelope. It does not imply:

- acceptance;
- agreement;
- consent to reply;
- consent to disclose;
- endorsement of an interpretation;
- a delivery or read receipt.

Accept, decline, not yet, ask one bounded question, seek a chosen reviewer, and end the exchange must remain distinct decisions.

### 3.3 A reply is a new sovereign signal

A reply is never an automatic continuation. It requires:

- local acceptance of the received signal;
- a separately authored response;
- review of its exact content and destination;
- fresh consent;
- exact reply-policy compliance.

Incoming material must never execute tools, invoke agents, trigger publication, or cause an autonomous response.

### 3.4 Privacy is not isolation

Private communication must not be designed to separate someone from support. The person must be able to pause, leave, or involve a human they choose.

Reviewer access is a new Gate crossing. It requires its own content selection, purpose, audience, expiry, consent, and capability verification.

## 4. Proposed Private Signal v2 protocol

### 4.1 Local cryptography

The shelved design used browser-native:

- P-256 ECDH for shared-secret agreement;
- HKDF-SHA-256 for context-bound key derivation;
- AES-256-GCM for authenticated encryption;
- SHA-256 canonical commitments and fingerprints;
- non-extractable private keys held in IndexedDB.

No server may receive:

- plaintext;
- private keys;
- decrypted findings;
- reply grants;
- replay state;
- anonymous source material.

There is no plaintext, server, or weaker-protocol fallback.

### 4.2 Recipient capability

A recipient-generated capability binds:

- protocol version;
- capability identifier;
- public encryption key;
- declared purpose;
- declared audience;
- capability expiry;
- maximum payload size;
- whether a reply is allowed;
- maximum replies;
- reply deadline;
- maximum reply size;
- canonical fingerprint.

Every bound field participates in canonical fingerprinting and validation.

### 4.3 Fingerprint ceremony

The capability file is unsigned and can be substituted by an intermediary. Before encryption, the sender must compare the complete capability fingerprint through a separate trusted channel.

Acceptable channels may include:

- an in-person comparison;
- a known voice or video call;
- a previously authenticated channel;
- a purpose-built verification ceremony with equivalent assurance.

A matching fingerprint verifies the capability file selected for encryption. It still does not prove every claim made by either party.

### 4.4 Envelope

The encrypted envelope binds:

- protocol version;
- envelope identifier;
- capability identifier and fingerprint;
- sender's ephemeral public key;
- cryptographic nonce;
- purpose;
- audience;
- created time;
- expiry;
- payload size;
- authenticated commitment;
- encrypted proposal and uncertainty;
- exact reply grant, if permitted.

Purpose, audience, version, expiry, size, and reply policy must match the verified capability exactly or fail closed.

### 4.5 Reply grant

When enabled, a reply grant permits exactly one bounded response and binds:

- the original signal commitment;
- one reply;
- exact byte limit;
- exact deadline;
- one-use reply public key.

The sender retains the corresponding non-extractable private key locally. Successful reply opening consumes the sender's local reply record and key.

### 4.6 Replay and expiry

The local vault tracks opened envelope commitments and reply consumption. It rejects:

- duplicate envelopes;
- reused replies;
- replies bound to another signal;
- expired capabilities;
- expired envelopes;
- expired reply grants;
- widened reply limits;
- unsupported protocol versions.

Only records proven expired may be removed automatically. Manual capability deletion is always available and may make future or unopened material unreadable.

### 4.7 Manual transfer

The shelved design performs no network sending. People manually transfer:

- recipient capability files;
- encrypted `.cst` envelopes;
- encrypted reply envelopes.

The transfer channel may still expose metadata such as timing, participants, filenames, and approximate size. Private Signal cannot control another channel's retention or surveillance policy.

## 5. Local Ethos review

The existing server-backed Ethos Gate must not receive Private Signal plaintext. Its complete proposal path uses an API server, PostgreSQL, and an external model and may persist derived assessments.

Any future integration requires a browser-safe, side-effect-free extraction with:

- no network capability;
- no server or database imports;
- no model calls;
- no logging or analytics;
- no persistence by default;
- no tool execution;
- immutable source preservation;
- deterministic, editable, dismissible findings.

### 5.1 Protocol gate versus advisory Ethos

These are separate layers.

The **Private Signal protocol gate** may hard-block:

- invalid format or cryptography;
- unverified fingerprint;
- replay;
- expiry;
- purpose or audience mismatch;
- payload-limit violation;
- unauthorized reply;
- missing required consent;
- active content that cannot be rendered inert.

The **local Ethos review** must not hard-block meaning or acceptance. It may only return:

- observations;
- questions;
- proposed interpretations;
- an explicit “review unavailable” state.

Missing analysis must never be converted into a passed invariant.

### 5.2 “Dark matter” as an interpretive aid

“Dark matter” is metaphorical language for hidden relational influence, not literal cosmological detection or supernatural adjudication.

Permitted categories:

- hidden assumption;
- missing context;
- unstated relationship;
- boundary pressure;
- alternative interpretation;
- unknown or unresolved material.

Examples:

- **Observation:** “The message includes a deadline but does not explain why it exists.”
- **Question:** “Would accepting this request broaden the audience beyond the named capability audience?”
- **Proposed interpretation:** “This could be read as making continued contact conditional on immediate agreement.”
- **Unknown:** “The encrypted envelope does not establish its sender's identity.”

Forbidden outputs include:

- “The sender is manipulating you.”
- “The sender is delusional.”
- “This message is evil.”
- “The sender has authority.”
- “This is objectively true.”
- “Encryption proves who sent it.”

### 5.3 Coercion observations

A future local review may surface, without diagnosing the sender:

- manufactured urgency;
- demands for secrecy or isolation;
- unquestionable authority claims;
- threats or penalties for refusal;
- purpose or audience expansion;
- embedded executable instructions;
- requests for credentials, money, custody, or surrendered decision-making;
- pressure to avoid a chosen reviewer;
- claims that encryption proves identity or truth.

Lexical overlap is not semantic proof. A keeper-language match must be described as an observation, not an established contradiction.

## 6. Threat model

### 6.1 Protected assets

- plaintext;
- recipient and reply private keys;
- capability fingerprint;
- keeper statements;
- local findings;
- recipient decisions;
- reviewer identity;
- reply authorization.

### 6.2 Adversaries and failures

- malicious or coercive sender;
- capability substitution;
- tampered or replayed envelope;
- compromised browser extension;
- cross-site scripting;
- modified deployment;
- accidental network request;
- logging, analytics, or crash-report leakage;
- stale or lost capability;
- key loss after clearing browser data;
- over-authoritative doctrine;
- substring false positives;
- reviewer scope expansion;
- rich content interpreted as active instructions.

### 6.3 Required mitigations

- strict Content Security Policy;
- no third-party scripts on the private surface;
- inert text rendering;
- dependency and supply-chain review;
- no plaintext in URLs, errors, logs, or telemetry;
- source-preservation tests;
- network and storage spies in tests;
- short expiry and small payload defaults;
- replies disabled by default;
- one reply maximum when enabled;
- clear key-loss and metadata warnings;
- security contact and incident process;
- independent deployed-build review.

No central private-key recovery backdoor is permitted. Optional recovery, if ever built, must be person-controlled and encrypted before leaving the device.

## 7. Release risks

The major risks are:

1. Encryption being mistaken for identity or truth.
2. Privacy concealing coercion or abuse.
3. Incoming instructions reaching tools or agents.
4. Ethos observations acquiring false authority.
5. Endpoint compromise despite correct cryptography.
6. Permanent key loss.
7. Metadata exposure through transfer channels.
8. Reviewer access silently broadening the audience.
9. Discovery, bulk delivery, or automation scaling abuse.
10. Marketing claims exceeding evidence.

Safety must not depend on keeping the protocol secret. Assume attackers can inspect the client, format, algorithms, validators, and error behavior.

## 8. Reactivation gates

Private reciprocal exchange must remain shelved until all of the following are complete:

### 8.1 Technical

- Independent cryptographic review of the final protocol.
- Independent browser-security review of the deployed application.
- Browser-safe local Ethos package with an enforceable no-side-effects boundary.
- Strong CSP and no third-party execution on the private surface.
- Tests proving plaintext never reaches network, storage outside the local vault, logs, analytics, URLs, tools, or models.
- Tamper, substitution, replay, expiry, widened-policy, wrong-recipient, and key-loss tests.
- Accessibility and mobile-browser testing.

### 8.2 Human safety

- Controlled invited pilot.
- Evidence that participants understand that encryption does not prove identity or truth.
- Coercion, secrecy, urgency, financial request, authority claim, and reviewer-avoidance scenarios reviewed with appropriate independent expertise.
- Refusal, not-yet, reviewer, and exit paths tested with users.
- No claim of diagnosis, crisis assessment, supernatural validation, or universal safety.

### 8.3 Operations and governance

- Published threat model and protocol limits.
- Vulnerability-reporting channel.
- Incident-response and release-revocation procedure.
- Supported-browser and device assumptions.
- Key-loss and metadata documentation.
- Governance for protocol changes and compatibility.
- Product-owner approval for any transport, discovery, attachment, or automation feature.

### 8.4 Deliberately absent from the first future pilot

- public recipient directory;
- anonymous bulk delivery;
- automatic sending or replies;
- agent-to-agent execution;
- active HTML or attachments;
- background decryption;
- central key recovery;
- server-side plaintext analysis;
- sender trust or safety scores;
- engagement and virality features;
- silent protocol upgrades.

## 9. Released product boundary

The current releasable Codetry experience is the mobile-first Signal Builder:

- capture an idea in its native shape;
- preserve the untouched source;
- identify sequence, relationships, audience, purpose, privacy, and uncertainty;
- produce editable faithful, plain-language, X, and Nostr proposals;
- label every bridge as a proposal rather than truth;
- let the person correct or reject connective tissue;
- provide the first completed idea as an unconditional local download;
- require explicit destination approval before publication;
- invalidate approval after edits;
- allow refusal and exit without loss of the gift.

This one-way communication aid does not include Private Signal, encrypted reciprocal exchange, unknown-source interpretation, or local Ethos adjudication.

## 10. Canonical rule

> Make hidden connective tissue inspectable without making Codetry the authority over meaning. Protect private exchange without presenting privacy as safety. Preserve uncertainty, refusal, and human choice at every Gate.
