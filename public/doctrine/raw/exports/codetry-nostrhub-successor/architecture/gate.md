# Gate

**Evidence label: doctrine summary plus one included software component.** The
summary describes the intended boundary; the included package is a limited
reference implementation, not a deployed service.

## The boundary

The Gate governs a named crossing between vocabularies. It keeps the source
visible while a particular mapping or substitution is considered and leaves
unmatched material unchanged. A proposed or matched term is not a person's
consent, a Refused-shelf decision, or authority for a new use.

## Evidence and limits

- **Doctrine:** internal material describes the Gate as a two-sided vocabulary
  relationship with explicit mappings, substitutions, and refusal.
- **Included implementation:** `codetry-gate-cavity/src/gate/` contains the
  selected Gate logic and account-backed route. The Cavity also uses the exact
  matching helper locally with only the current author's enabled mappings and
  substitutions to prepare a separate crossing proposal.
- **Synthetic tests:** package-local tests check selected matching and route
  cases. Test success establishes only the tested software behavior.
- **Integrated demonstration:** the local browser demo includes a teaching
  example of a mapping; it is not connected to a live Gate service.
- **Human evidence:** no user study or observed care outcome is included.
- **Boundary:** the Cavity proposal is not a release decision, consent, or
  Refused-shelf verdict. It does not call the account-backed Gate API or read
  the other participant's ledger.
- **Proposal / unknown:** receiving-organization enforcement, deployment
  behavior, and interoperability with independently built Gate systems are not
  demonstrated in this package.

The implementation's operational and security limitations are documented in
the package's README, connection boundaries, and review checklist. Read those
before running or adapting it.

**Source:** summary of `docs/the-gate.md`, the implementation evidence map, and
the included package documentation. The internal doctrine file is not copied
here.
