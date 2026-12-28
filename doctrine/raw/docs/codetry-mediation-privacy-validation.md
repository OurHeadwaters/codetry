# Codetry Mediation Cavity privacy validation

This note records what the current implementation and automated two-participant HTTP test establish. It is not a penetration test, an independent security review, or a guarantee about browser or hosting-provider behavior.

## Tested boundary

`artifacts/api-server/src/routes/__tests__/codetry-mediation-route.test.ts` exercises two real bearer-token participants through the HTTP router and test database:

- Each participant completes their own ledger-review marker and separately consents.
- Each creates a distinct unreleased preparation note.
- Each view contains only that participant's private preparation; neither shared view contains either note before release.
- Attempts by the other participant to release or withdraw an item return not found.
- An author release makes the selected item visible in the shared view for its recipient.
- The author can withdraw that item; it disappears from the other participant's current shared view, while remaining in the author's private preparation.
- A participant cannot include the other person's material in an export. The permitted export contains only the requesting participant's selected material.
- Expiry returns `410`, deletes temporary material rows, and marks the session expired.

`artifacts/headwaters/src/mediation/personal-ledger.test.ts` checks that purchaser and guest ledgers are stored and read using different browser `sessionStorage` keys. The API test verifies that the server stores only each participant's ledger-review timestamp, not the ledger terms.

`artifacts/headwaters/src/pages/CodetryMediationPage.test.tsx` checks the participant-facing panels with two role-specific browser sessions: the purchaser initially sees only their unreleased note, a release appears in the guest's shared panel, and withdrawal removes it from both shared panels while preserving the author's private note.

## What is encrypted, and what is not

- **Not end-to-end encrypted.** Preparation text is sent to the API and stored as ordinary text in `codetry_mediation_materials.text`; release data is stored in `released` JSON. The database schema does not encrypt these fields at the application layer. Encryption-at-rest behavior of the hosting/database provider is outside this code-level test and is not asserted here.
- **Browser ledger and session token:** session-specific ledger terms and the bearer session credential are plaintext in separate browser `sessionStorage` entries; ledger keys are separated by session and participant slot. The app does not clear these entries when the server session closes or expires. They normally leave with the browser tab's session storage, but this is not a cryptographic boundary against someone who can use the same browser profile, inspect browser storage, run injected script, or access a restored browser session.
- **Server preparation:** private notes are plaintext on the server while the session remains open. Bearer-token checks and author-slot filters control API disclosure; they do not hide content from the server or database operators.
- **After release:** the recipient can read, copy, screenshot, or otherwise retain a released item. Withdrawal hides it from the current shared API view but cannot revoke copies already made or erase the author's server-side private item immediately.
- **Export:** export content is returned to the requesting browser for download. The server records a digest, owner slot, and item count, not the export body. Once downloaded or copied, an export is outside the Cavity's deletion control.

## Logs and retained records

The Cavity route does not log preparation bodies. API request logging in `artifacts/api-server/src/app.ts` serializes request ID, method, path without query, and response status; it does not serialize the request body. The configured logger redacts authorization headers. This does not establish what external proxy, browser, database-provider, or infrastructure logs retain; their settings must be checked separately.

On session close by both participants, or on expiry, the application deletes temporary material rows. Expiry is checked on access and by a periodic one-minute sweep. The configured session lifetime defaults to 72 hours and is bounded to 1–168 hours. The session row and lifecycle timestamps remain. Receipt rows can remain after content deletion and contain digests plus limited lifecycle metadata; treat those digests as sensitive because hashes of guessable text can sometimes be tested against candidate wording. A single participant closing does not immediately erase the other participant's session material.

## Limits of the evidence

These tests establish the checked API responses and database effects in the test environment. They do not inspect a production database, hosting-provider backups, proxy logs, browser extensions, screenshots, downloads, or client devices. They do not prove that a deployment is configured with a particular transport or storage encryption policy.
