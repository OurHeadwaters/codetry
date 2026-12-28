# BUZZ Channels — Categorization Scheme and Ephemeral TTL Convention

_Part of the BUZZ Edge Atrium integration. Companion to `buzz-atrium.md` (archive reference, not in public set)._

---

## What is a BUZZ channel?

A BUZZ channel is a named scope on the Headwaters Nostr relay identified by an `h` tag value. Clients subscribe to a channel by filtering on `["#h", ["<h-value>"]]`. The relay's in-memory buffer and the `buzz_channels` table both track channels.

There is always one default channel: `edge-atrium` (the well-known `h` tag for unscoped relay traffic). Named channels are additional scopes for focused work.

---

## Channel categories

Five categories are supported. The category is stored in `buzz_channels.category` and broadcast as a `["category", "<value>"]` tag on the channel-creation event (kind 9).

| Category | Zone terrain | Typical use | Default TTL |
|---|---|---|---|
| `general` | Any | Unscoped persistent channels | None (persistent) |
| `workbench` | Zone 2 — The Worn Path | Contract coordination, production session | None (persistent) |
| `hh` | Zone 3 — Greenhouse | Helping Hands task coordination | None (persistent) |
| `river-smith` | Zone 3 — XRPL settlement | River Smith producer briefings | 4 h (default) |
| `lab` | Zone 5 — The Edge | Short-lived agent experiment channels | 1 h (default) |

Categories are an enum in the DB (`buzz_channel_category`). Clients should render a colour-coded badge per category — suggested palette:

| Category | Badge colour |
|---|---|
| `general` | Muted amber/paper |
| `workbench` | Warm ochre / tool-belt brown |
| `hh` | Green (mutual aid) |
| `river-smith` | Teal / XRPL blue |
| `lab` | Purple / experimental |

---

## Ephemeral channels and NIP-40 expiry

### NIP-40 per-event expiry

The relay honours the NIP-40 `["expiry", "<unix-timestamp>"]` tag on every inbound event. An event whose expiry timestamp has already passed is dropped immediately — it is never stored in the in-memory buffer and never written to `atrium_announcements`. A 60-second background interval prunes events that have since expired from the buffer.

### Channel-level TTL

When creating a channel, callers may supply `ttlMinutes` (1–480, max 8 hours). The relay sets `expiresAt = now + ttlMinutes` in `buzz_channels`. The GET endpoint filters out channels whose `expiresAt` is in the past. A channel with no `ttlMinutes` is persistent.

When the UI displays an ephemeral channel, it shows the remaining TTL computed as `expiresAt − now`.

### Relationship between NIP-40 event expiry and channel expiry

These are independent:

- **NIP-40 event expiry** — enforced per-message at the relay level. Short-lived messages inside a persistent channel are fine.
- **Channel-level TTL** — controls when the channel itself stops appearing in the active channel list. It does NOT forcibly delete messages; the relay's in-memory ring buffer naturally evicts old events as new ones arrive.

---

## Creating a channel

`POST /api/nostr/channels` — auth-gated (session cookie required).

```json
{
  "name": "Lab — Agent Run 2026-07-27",
  "category": "lab",
  "ttlMinutes": 60
}
```

Returns:

```json
{
  "channelId": "abc123xyz789",
  "h": "hw-lab-abc123xyz789",
  "expiresAt": "2026-07-27T03:00:00.000Z"
}
```

The `h` value is what clients use in their Nostr filter. Copy it from the BuzzAtriumPanel "Channels" section.

---

## Querying active channels

`GET /api/nostr/channels` — public (no auth required).

Returns an array of active (non-expired) channels sorted by creation date, newest first:

```json
[
  {
    "channelId": "abc123xyz789",
    "h": "hw-lab-abc123xyz789",
    "name": "Lab — Agent Run 2026-07-27",
    "category": "lab",
    "expiresAt": "2026-07-27T03:00:00.000Z",
    "ttlRemainingMs": 3241000,
    "createdAt": "2026-07-27T02:00:00.000Z"
  }
]
```

`ttlRemainingMs` is `null` for persistent channels.

---

## BuzzAtriumPanel UI

The BuzzAtriumPanel shows a "Channels" section beneath the relay config. Each channel row displays:

- Name and category badge (colour-coded)
- Time-remaining countdown for ephemeral channels (`Xh Ym left`)
- A copy button for the `h` value (for use in a Nostr client)

---

## Named gaps

- No automatic cleanup of the `buzz_channels` DB row after expiry — rows persist indefinitely in the table, the API just excludes them. A periodic DB vacuum is a future consideration.
- No NIP-28 channel metadata events — this is a lightweight local convention.
- Cross-relay channel propagation is out of scope.
