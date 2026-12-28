# The Mermaid Engine

*A generative art system born from living watershed data.*

The Mermaid Engine is the Museum's generative artistry layer. Each Symphony is not drawn by hand — it is *derived* from a community health reading. The Sandman's four instruments (avalanche health, frustration index, sandpile score, cascade depth) become the score; the Mermaid Engine translates that score into a standing wave of colour and form.

## What it does

When the Sandman completes a community health reading, the Mermaid Engine reads the result as an acoustic score:

- **Wave count** — derived from the sandpile score; more complex structure at higher criticality
- **Amplitude** — set by the frustration index; wide swings under tension, tight waves in coherence
- **Colour family** — chosen by the health range: water-blues in mid-health, ember-golds under high frustration, stone-greys in the subcritical range
- **Cascade depth** — controls how many nested wave layers are rendered; a deep cascade produces richer visual layering

The output is a deterministic SVG — the same score always produces the same image. The artwork *is* the reading; there is no aesthetic choice layered on top.

## Provenance chain

Each Symphony carries its community health reading in full: the reading date, the verdict, and all four instrument scores are displayed on the piece's detail page. When the piece is minted on XRPL, the scores are embedded in the transaction memo — the chain of custody runs from community event → Sandman reading → Mermaid Engine image → on-chain certificate.

## Revenue model

Each Symphony has a single collector. Purchase price splits evenly — 50% to the Founder/Setup bucket (infrastructure for the watershed), 50% to the Artists Well (flowing onward to community distribution through the Reservoir). The 50/50 split is the Eave Rule made visible: the artwork earns for the community it came from.

## What this is not

The Mermaid Engine does not generate arbitrary art. It does not accept creative input from the steward or buyer. The score is the community's; the Engine only renders what the water says.
