# Adding a Compass Doctrine Card

All cards live in one file: `lib/compass-data/src/doctrine-data.ts` (package `@workspace/compass-data`).

Every card is an object in the `EMBODIED_PRACTICE_DOCTRINE` array. To add a new one, append an object with the seven required fields below and the two optional link fields if the card has a print page or Paper Layer entry.

---

## The seven required fields

| Field | Type | What to put here |
|---|---|---|
| `slug` | `string` | Kebab-case identifier matching the doc filename. Used as a CSS id and for any future deep-links. Example: `'the-earth-kit'` |
| `title` | `string` | The display name exactly as it appears in the doctrine doc. Example: `'The Earth Kit'` |
| `hook` | `string` | One sentence — the card's opening line. Keep it tight: a phrase, not a paragraph. |
| `body` | `string` | Two to five sentences. The practitioner's read: what the instrument does and when to reach for it. No headings, no lists. |
| `companions` | `string[]` | Titles (not slugs) of related cards shown as badge links at the bottom. Use exact title strings. |
| `category` | `string` | A short label displayed above the title. Convention: `'Doctrine · <terrain>'` or `'Kit · <terrain>'`. Look at existing cards for the pattern. |
| `variant` | `'green' \| 'gold'` | Controls the card's colour. See variant semantics below. |

---

## The two optional link fields

| Field | Type | What to put here |
|---|---|---|
| `paperLayerHref` | `string` | Path to the Paper Layer doc page for this card. Example: `'/suite/docs/the-earth-kit'` |
| `printHref` | `string` | Path to the Print Suite page for this card. Example: `'/suite/the-earth-kit'` |

Omit either field if the page does not exist yet — the card renders fine without it.

---

## Variant semantics

New cards use one of two variants:

| Variant | Colour | Intended for |
|---|---|---|
| `green` | Muted green / parchment | **Doctrine cards** — concepts, frameworks, and instruments the reader encounters as ideas first. Default choice when in doubt. |
| `gold` | Warm gold | **Kit cards** — practitioner instruments where the mechanism is primarily embodied (motor memory, body-forward forms, physical practice). |

When in doubt, use `green`.

> **Note on `amber`:** One existing card (The Sleeper Cell) uses `'amber'` as a legacy classification. Do not use `amber` for new cards — it is not part of the two-variant contributor convention.

---

## Minimal example

```ts
{
  slug: 'the-earth-kit',
  title: 'The Earth Kit',
  hook: 'Lifecycle crossings — the stamp that turns assessment into rite of passage.',
  body: 'Every person who crosses a threshold without a witness carries the absence forward. The Earth Kit stamps the crossing: a named sentence spoken to the person, not about them. Prevention arm: Zone 0 as dementia protection infrastructure (hippocampal integrity via food, rest, and recognition). Recovery arm: for someone in coordinate loss, the external map is load-bearing.',
  companions: ['The Shattered Kit', 'The Violated Kit', 'The Gyroscope Activation'],
  category: 'Kit · Lifecycle',
  variant: 'green',
  paperLayerHref: '/suite/docs/the-earth-kit',
  printHref: '/suite/the-earth-kit',
},
```

---

## Checklist

- [ ] `slug` matches the doc filename (kebab-case)
- [ ] `hook` is one sentence or tight phrase — no period needed if it reads as a fragment label
- [ ] `body` is prose only — no markdown headings or bullet lists (they will render as literal characters)
- [ ] `companions` uses exact title strings, not slugs
- [ ] `variant` is `'green'` (doctrine) or `'gold'` (embodied kit) — TypeScript will catch anything else at build time
- [ ] Optional links added if Print Suite / Paper Layer pages exist
