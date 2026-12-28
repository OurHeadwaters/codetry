# Mediation Cavity

**Evidence label: standalone release-candidate implementation, synthetic tests,
and a limited local demonstration.** It is not a production service or a
validated two-person care workflow.

## Purpose

The Cavity provides a two-person workflow for separate preparation, independent
consent, bounded sharing, participant review, and closure. A participant's
source wording remains distinct from a proposed crossing copy. Each participant
keeps their own private two-state ledger.

## Evidence and limits

- **Doctrine:** purpose, recipient, scope, prohibited use, consent, version,
  withdrawal, and closure are represented in the package contract.
- **Included implementation:** the UI and API source are in
  `codetry-gate-cavity/src/mediation/` and `src/ui/`. A participant can use
  their own browser ledger and the local Gate matching helper to create an
  editable, encrypted proposal beside the unchanged source. Saving the proposal
  is not release; the author makes a separate per-item release decision.
- **Included implementation:** the package has a PostgreSQL adapter, migration
  runner, client-side encryption, ciphertext-only API envelopes, and host
  integration seams. Its Cavity path does not call the account-backed Gate API
  or read the other participant's ledger.
- **Synthetic tests:** the current source includes selected contract, route,
  ledger, proposal, and Nostr identity tests. The checked-in verification record
  reports earlier test and disposable-PostgreSQL results; it predates the latest
  proposal-flow changes. In this preparation, 28 targeted contract, encryption,
  and personal-ledger tests passed; the full run could not load three suites
  because the local package copy lacks `pg`. See the release validation report.
- **Integrated demonstration:** `codetry-gate-cavity/demo/` simulates two
  fictional participants in one browser tab. It does not connect to the API or
  two real devices.
- **Human evidence:** no real-person rehearsal or human-outcome study is
  included.
- **Proposal / unknown:** independent cryptographic review, device/browser
  compatibility, host configuration, backups, logs, recovery, and the deployed
  path remain unverified.

The API is designed to receive ciphertext for participant content, but the
package is not approved for real information. Nostr proves control of a signing
key only, not identity, consent, or authority. The Cavity does not call the
account-backed Gate API or read the other participant's ledger. Its local
proposal flow does not decide whether material may cross or whether either
participant consents. Use synthetic examples only.

**Source:** summary of the package's own README, `connection-and-boundaries.md` (internal reference, not in public set),
`encryption-plan.md` (internal reference, not in public set), `review-checklist.md` (internal reference, not in public set), and `verification.md` (internal reference, not in public set).
