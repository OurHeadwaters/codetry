# Context-First Discovery Layer

**Status:** Research and product-design proposal; not implemented or approved  
**Research snapshot:** 2026-12-04  
**Scope:** Discovery of public or explicitly shared material by a person's chosen question, situation, project, and time window

## Executive recommendation

Test a user-started, context-bounded discovery session before building a continuous feed. A person should name what they are exploring, choose a period and starting sources, and receive a small, inspectable set of results. Each result should explain its match and show the source path that brought it into view. The person—not a network-wide score—decides whether to save a source, follow it for this context, widen the search, or stop.

This is a proposal, not a finding that context-first discovery is more relevant, safer, or less distracting. The smallest useful next test is a clickable or paper prototype using a shared, fixed source corpus alongside matched feed and forum views. Do not connect it to a live relay, real care or household data, or the Resonant Field Simulation.

The core separation is:

> Discovery makes a source easier to inspect. It does not make the source true, endorsed, authorized, consensual, or fit for consequential action.

## 1. Evidence baseline and boundaries

### Existing project contracts

The proposal follows these current project boundaries:

- Headwaters' meaning-sovereignty contract makes origin, custody, purpose, scope, decision, provenance, reversibility, contestability, and exit the cross-node facts. It does not establish a universal interpretation or vocabulary. A receiving interpretation remains beside the source, not over it. See [`docs/meaning-sovereignty.md`](meaning-sovereignty.md).
- The Event-to-Trust chain treats trust as evidence-specific and purpose-specific reliance, not a general property of a person, household, institution, or model. See `event-to-trust-chain.md` (archive reference, not in public set).
- Nostr key control, account registration, relay access, follows, or engagement do not establish identity, accuracy, consent, credentials, unique humanity, or authority. See `system-npub-relay.md` (archive reference, not in public set), `nostr-system-npub.md` (archive reference, not in public set), and `aquifer-tsp-discovery-handoff.md` (archive reference, not in public set).
- The project's relay handles subscriptions with filters such as kinds, authors, tags, `since`, and `until`, and currently keeps a capped in-memory event buffer. Its documented NIP set does not include NIP-50 search. Relay subscriptions can deliver newly matching events while open; an explicitly bounded query is not automatically a non-pushed experience. See [`artifacts/api-server/src/lib/nostr-relay.ts`](../artifacts/api-server/src/lib/nostr-relay.ts) and `system-npub-relay.md` (archive reference, not in public set).
- The practitioner-feed route ranks by engagement, then event time, then event ID. The project explicitly qualifies this as activity rather than trust; author profile enrichment is mutable and is not part of the signed event. Its DTO is not a complete signed discussion envelope. See [`artifacts/api-server/src/routes/nostr-practitioner.ts`](../artifacts/api-server/src/routes/nostr-practitioner.ts) and `aquifer-tsp-discovery-handoff.md` (archive reference, not in public set).
- `community-layer-filtering.md` (archive reference, not in public set) is an earlier progressive-discovery proposal, not an implemented service. It proposes weighted tag overlap, registry linkage, and zone proximity. This document does not treat that composite score or proposed endpoint as deployed evidence; it recommends a more inspectable, context-local interaction and leaves scoring as an open design choice.

### Protocol capability, client behavior, and proposal are different claims

The Nostr protocol specifies signed event envelopes, event references, filters, subscriptions, replaceable lists, relay hints, optional search, and some moderation primitives. It does **not** specify one global timeline, a universal relevance function, a canonical web of trust, or a single interpretation of the social graph.

Current client documentation is evidence about the named client documentation, not all Nostr clients and not necessarily every current app-store build. In particular, the repositories and help pages below are mutable. They were retrieved on **2026-12-04**; the comparison should be rechecked against named release versions before a user study or product commitment.

| Label | Finding used here | Source and uncertainty |
|---|---|---|
| **Protocol capability** | NIP-01 defines signed events, `REQ`/`CLOSE`, filters for kinds, authors, tags, `since`, `until`, and `limit`, plus the ability for a relay to send later matching events until a subscription is closed. A client can request a bounded historical slice, but must close or otherwise stop a live subscription to avoid continued delivery. This is transport/query behavior, not discovery ranking. | [NIP-01](https://github.com/nostr-protocol/nips/blob/master/01.md), current specification text retrieved 2026-12-04. It is marked draft/mandatory in the retrieved document; the moving `master` branch is not a version pin. |
| **Protocol capability** | NIP-02 kind 3 is a replaceable follow list. It can support profile discovery or suggestions based on other lists, but those are optional client uses; following does not assert truth or trustworthiness. | [NIP-02](https://github.com/nostr-protocol/nips/blob/master/02.md), retrieved 2026-12-04; marked final/optional. |
| **Protocol capability** | NIP-51 describes public/private lists and multiple named sets, including follow sets and curation sets. The spec says clients may use sets to enhance profile or browsing experiences; it does not require a client to display them or define their quality. | [NIP-51](https://github.com/nostr-protocol/nips/blob/master/51.md), retrieved 2026-12-04; marked draft/optional. |
| **Protocol capability** | NIP-65 kind 10002 advertises read/write relay preferences and gives clients routing guidance. It does not guarantee that a relay has every event, is neutral, or will remain available. | [NIP-65](https://github.com/nostr-protocol/nips/blob/master/65.md), retrieved 2026-12-04; marked draft/optional. |
| **Protocol capability** | NIP-50 describes optional relay search. Results are ordered by each relay's implementation-defined quality, not a shared relevance standard; clients are advised to consult multiple supporting relays and may verify search matches. | [NIP-50](https://github.com/nostr-protocol/nips/blob/master/50.md), retrieved 2026-12-04; marked draft/optional. The Headwaters relay docs say this NIP is not implemented there. |
| **Protocol capability** | NIP-10 gives conventions for thread references; these references can help a client show a reply path, but do not prove agreement, endorsement, or a complete thread. | [NIP-10](https://github.com/nostr-protocol/nips/blob/master/10.md), retrieved 2026-12-04; marked draft/optional. |
| **Protocol capability** | NIP-72 describes moderated communities, but the current NIP itself warns that it is “unrecommended” and points readers to NIP-29 instead. Approval events are one community moderation pattern, not a universal reputation signal. | [NIP-72](https://github.com/nostr-protocol/nips/blob/master/72.md), retrieved 2026-12-04. |
| **Protocol capability** | NIP-56 reports are subjective signals. Clients and relays may act on them differently; the NIP cautions that automated relay moderation from reports can be gamed. | [NIP-56](https://github.com/nostr-protocol/nips/blob/master/56.md), retrieved 2026-12-04; marked optional. |
| **Protocol capability** | NIP-42 authenticates a client to a relay for access control. It establishes a signed key's authentication for that relay session, not a real-world identity, trustworthy conduct, or authority outside the relay's access decision. | [NIP-42](https://github.com/nostr-protocol/nips/blob/master/42.md), retrieved 2026-12-04; marked draft/optional. |
| **Client behavior (documented)** | Damus documents a personal feed from followed accounts and a separate global feed. It also lists supported NIPs. That supports a client-level example of follow-based and global discovery, not a claim that every Damus version uses a particular ranking or that all clients behave this way. | [Damus README and Getting Started](https://github.com/damus-io/damus), repository documentation retrieved 2026-12-04. The repository's default branch is mutable; no app-store build was audited. |
| **Client behavior (documented)** | noStrudel describes itself as an explorer for Nostr that aims to show underlying events. This is a client-specific example of making protocol objects inspectable, not evidence that provenance is always easy for users to interpret. | [noStrudel README](https://github.com/hzrd149/nostrudel), retrieved 2026-12-04. Its README says the client is still in development; no live-session usability test was performed. |
| **Forum behavior (documented)** | Discourse's current new-user guide describes browsing Latest, filtering by category or tag, viewing Top/activity, and unread topics. These affordances show a forum pattern with named topical containers and distinct time/activity views; they do not imply that every forum implements the same model. | [Understanding Discourse for new users](https://meta.discourse.org/t/understanding-discourse-for-new-users/96331), published 2018-09-07 and retrieved 2026-12-04. The page includes later edits; this is one product example, not a survey of all forums. |
| **Proposed behavior** | The context-first flow, local source paths, explanation labels, bounded path expansion, quiet-by-default operation, and evaluation measures below are recommendations only. They are not NIPs, current client functions, or deployed Headwaters features. | This proposal, dated 2026-12-04. |

## 2. Discovery approaches compared

These are representative patterns, not claims that every product in a category behaves identically. “X-like” means a centralized, continuously updated feed ordered by a platform-selected ranking policy. “Nostr” means a protocol ecosystem plus whichever client, relays, indexes, and settings a person actually uses. “Forum” means topic/category-oriented discovery with a Latest/Top or equivalent list and threaded discussion.

| Dimension | Centralized ranked feed (X-like) | Nostr protocol and clients | Traditional forum pattern |
|---|---|---|---|
| **Discovery** | A platform can combine follows, interaction, popularity, inferred interests, and paid or editorial promotion. It can surface distant material quickly, but the exact ranking can be opaque and change centrally. | Protocol filters retrieve selected events; clients may add follow feeds, global views, lists, search, relay-specific feeds, or other ranking. There is no single protocol-defined feed or universal ranking. Discovery depends on client and relay/index choices. | Categories, tags, search, latest/new/top lists, and topic links provide structured entry points. Discovery can be slower and locally legible, but depends on the forum's taxonomy and the user knowing where to look. |
| **Context** | Often inferred from account history and platform activity; user-created lists or topics may help, but the persistent account feed is typically broader than one task. | A client can form a query from authors, kinds, tags, references, and relay sources. Protocol filters do not encode a person's full situation or why it matters. A client has to supply that interface and policy. | Categories and tags provide explicit topic boundaries; individual threads preserve local conversational context. The member or moderators usually shape the taxonomy. |
| **Time bounds** | Usually recency is a feature of ranking; custom date windows may be secondary or unavailable. A continuously updating timeline makes the time horizon easy to lose. | NIP-01 includes inclusive `since`/`until` timestamps. A client can use them for a bounded request, but an open subscription can continue sending new events until closed. Relay data retention and clock behavior vary. | Latest, unread, and activity views provide useful time cues; history is normally accessible by topic or search. Exact date-window controls vary by installation. |
| **Source visibility** | The ranking system and paid/personalization factors may be difficult to reconstruct. The author and post are visible, but why the item was selected may not be. | Signed event author and tags are part of the event model; relay provenance and the client's aggregation path may not be apparent in the UI. Event signatures establish event integrity/attribution to a key, not identity or claim truth. | Category, tag, thread, and forum identity are often visible. Moderation and curation decisions may still be difficult to audit across forums or over time. |
| **User control** | Users can follow, mute, block, change settings, or leave, but ranking and service behavior remain platform-controlled. | Users can select clients, keys, follows, lists, and relays. Practical portability depends on interoperable clients, event availability, list support, and usable export. A relay can still filter, censor, lose, or omit material. | Users can choose sections, categories, notifications, and sometimes bookmarks; the forum operator controls the service, account rules, retention, and export. |
| **Moderation** | Platform enforcement and ranking/visibility controls are centralized and can act quickly. Rules and appeals are platform-specific; errors or inconsistent enforcement can have broad reach. | Relays and clients can apply different rules; reports and community approvals are optional signals. The result can be plural moderation, but also uneven policy, spam exposure, and uncertainty about removals. | Forum moderators and administrators can apply community rules, category permissions, flags, slow mode, and topic closure. Governance is locally visible to varying degrees, but depends on operator capacity and legitimacy. |
| **Serendipity** | Strong potential for unexpected reach through recommendation, but it can reward popularity, outrage, or optimized engagement. | Can come from public relays, global views, recommendations, lists, and cross-client discovery; coverage is fragmented by relay and client. | Can come from adjacent topics, related links, tags, and community browsing; serendipity is often bounded by the forum's membership and taxonomy. |
| **Overload** | Continuous ranking and notifications can invite repeated checking and make stopping difficult. Personalization may reduce volume while concealing the selection process. | Open subscriptions can push updates; multiple relays and feeds can create volume and duplication. Users may need client expertise to tune sources. | Topic lists can grow, but categories, unread state, bookmarks, and optional notification settings make a finite reading session easier to maintain. Large forums can still be overwhelming. |
| **Portability** | Feed state, ranking history, and moderation decisions are usually tied to the platform. Downloading posts is not the same as reproducing the feed. | Publicly signed events, replaceable lists, and relay hints are protocol-level building blocks. Events may be unavailable on chosen relays; clients interpret lists differently; private lists and local settings may not move seamlessly. | Forum data may be exportable by the operator, but reading state, taxonomy, moderation context, and identity are commonly installation-specific. |
| **Failure modes** | Platform outage, policy/ranker change, account lockout, ranking manipulation, opaque suppression, or a business model shift can change discovery for everyone. | Relay outages/omissions, incompatible clients, fragmented history, spam, Sybil activity, relay/client moderation divergence, and key loss or compromise. Key possession is not proof of a person. | Forum closure, operator capture, dead categories, moderator conflict, migration loss, siloed histories, or taxonomies that exclude emerging language. |

No approach wins across all dimensions. A ranked feed may be useful for rapid broad awareness; a Nostr client may offer key-level authorship and flexible source selection; a forum may preserve organized topical discussion. The design question is which interaction best serves a person's current task without hiding how results arrived.

## 3. Product-specific “web of trust”

For this proposal, a **web of trust** means a person's explicitly chosen, inspectable set of discovery relationships for a named context and time window. It is a map of *how material was encountered*, not an aggregate trust rating. Its links describe source selection, not source reliability.

The interface should use plain labels such as “you follow,” “included by this list,” “suggested by this curator,” or “reached through A → B.” Avoid a single badge such as “trusted,” a numerical trust score, or copy that turns key control, follower count, relay membership, engagement, or a curator's reputation into truth.

### Relationship options

| Choice | What it means in this product | Benefits | Risks and limits |
|---|---|---|---|
| **Explicit follows** | The user chooses a source directly for a context, or already follows that source and opts to use that follow for this search. Show the direct edge and let the user label its purpose locally. | Clear path, low interpretive ambiguity, easy to remove or pause. NIP-02 provides a portable follow-list primitive in compatible clients. | Can be costly to curate; favors people already known; a follow does not imply agreement, accuracy, consent, or endorsement. |
| **Chosen curators** | The user chooses a person or organization whose selected material may be used as a discovery route. The UI names the curator and the list/version or item through which a result appeared. | Makes editorial work discoverable and enables human selection instead of pure engagement ranking. | Curators can be captured, manipulated, exclusionary, mistaken, or unavailable. Their curation is not an endorsement by the user. Selection provenance must not be phrased as certification. |
| **Source/community lists** | The user selects a named set of sources, tags, relays, or communities for this context. The set's author, date/version, scope, and membership are visible where available. | Allows intentional bundles and context switching; NIP-51 offers list/set primitives, including curation sets and relay sets. | Lists can be stale, copied without context, poisoned, or difficult to compare. Some are private or client-local; support and portability vary. |
| **Bounded relationship paths** | Optional expansion follows explicit, visible edges from a chosen seed source: for example, a direct source's cited source, or one chosen curator's selected list. Default maximum depth: one additional hop, with depth shown and user-adjustable. | Finds sources beyond direct follows while exposing how they were reached. | A path can launder influence, amplify Sybil clusters, or make weak links look like social proof. Path distance is not trust distance. Each step must be independently visible and removable. |

### Recommended first-release policy (proposal)

1. Start with sources the person selects directly, plus context-specific lists or curators they separately choose.
2. Keep multi-hop expansion **off by default**. If tested, make one additional hop an explicit control and label every edge.
3. Do not rank by number of endorsements, shared follows, engagement, or path length. Use transparent filters first: time window, selected context, source type, and user-selected keywords/tags.
4. If ordering is needed, offer named modes such as **Newest**, **Source order**, and **Grouped by source**. Any later relevance ranking must state its inputs and be independently evaluated.
5. Keep a result's event/source identity, origin, created time, relay or retrieval source (when known), thread/list/context references, and any transform or summary separate. Mark unknown or unverifiable provenance as unknown; do not fill gaps by inference.
6. Offer visible moderation/report status as a separate, attributed decision by a named client, relay, community, or moderator. A report or removal is not a global truth judgment.
7. Treat following, saving, opening, reacting, or including an item in a list as interaction signals only. Do not reuse them as behavioral ranking evidence or permission for another purpose without a separate, explicit product decision.

These are design recommendations, not protocol requirements or implemented settings.

### Threats and mitigations to test

- **Sybil activity:** one actor controls or coordinates many keys/accounts. A key or account count is not a count of people. Do not use follower counts or graph centrality as a proxy for independent support. Show relationships and provenance; avoid claims of unique-human validation.
- **Brigading:** coordinated actors flood a topic, source list, report channel, or curator's edges. A time-bounded result window, source grouping, duplicate/near-duplicate review, and explicit report provenance may help inspection, but should not silently suppress items. Any rate limit or moderation rule needs a disclosed owner and appeal/contest path.
- **Bubbles and exclusion:** direct follows and chosen curators can reproduce the user's existing network, while personalization can hide unfamiliar sources. Offer an optional, clearly labeled “broaden sources” action that adds a new source class or community without changing the current set. Measure source diversity and user control; do not assume maximum diversity is always the user's goal.
- **Trust-as-truth:** repeated appearance, a familiar curator, a signed event, a credential, a relay allowlist, or a moderation decision can be misread as factual validation. Put a persistent boundary label near results: “This explains why it appeared; it does not verify the claim.”
- **Relay and index gaps:** a query only sees what selected relays/indexes return. Show query scope and known limits; distinguish “no results found” from “no result exists.” Do not claim completeness.
- **Privacy leakage:** search terms, context labels, and selected paths can expose sensitive interests if sent to a relay, analytics service, or curator. The prototype should use fictional/non-sensitive contexts and local static data. Any real implementation requires a separate data-flow and retention review.
- **Curation capture:** lists can silently change or become unavailable. Preserve the selected list identifier/version and the result's path-at-time-of-discovery; when current contents differ, show the change instead of rewriting past provenance.

## 4. Context-first interaction proposal

The following is an end-to-end interaction to test, not a built flow.

### A. Start with the person's own context

Prompt: **“What are you trying to understand or find right now?”**

Allow a short question, a named situation, or a project label. Offer optional facets—topic, place/setting if appropriate, source type, and language—without forcing a controlled vocabulary. Keep the user's phrase as written; any suggested tags remain optional and visibly suggested.

The person then chooses a time window:

- **Since a date**
- **Last 24 hours / 7 days / 30 days**
- **Choose dates**
- **No time limit**

Show the exact start and end, timezone, and whether the window refers to source-created time, retrieval time, or both. The suggested default is a finite period, not “live.”

### B. Choose where to look

Present explicit source options with plain descriptions:

- people/accounts the user selects;
- named lists and curators the user chooses;
- communities or forums selected for this question;
- public search/index sources, if supported and separately named.

Each source has a checkbox or add/remove control. Before searching, summarize: **“Looking in these 4 sources, from 1–30 November, for this question.”** Do not infer a user's selection from account history without asking.

### C. Show a finite, inspectable result set

Return a first page of a modest size (prototype recommendation: 10–20 results), grouped or filterable by source. Provide an explicit **Load more** action. Do not auto-refresh, autoplay, scroll-inject, or send push notifications by default.

Each result card should show:

- source author/key as represented by the source, with a plain note that key attribution is not identity proof;
- source event or forum/topic link and its source-created time;
- where available, retrieval relay/site and retrieval time;
- the exact match explanation, for example: “tag `community-gardens` matched your selected topic” or “this item is in the list you chose, ‘Local Growers’”;
- relationship path, e.g. “directly selected” or “Curator list → source,” with every intermediate step expandable;
- any summary or transformation marked as such, with a link to the original; and
- visible gaps such as “source time unavailable,” “relay hint not checked,” or “original item not retrieved.”

Do not show a hidden “relevance: 87” value. If ordering is not strictly chronological, name the ordering rule and the signals it uses.

### D. Let the user follow, inspect, or change a path

Actions are contextual and reversible:

- **Open source**: inspect the original where available.
- **Save for this context**: keep a local bookmark; does not endorse.
- **Use this source in this context**: add an explicit, scoped source relationship.
- **Explore this path**: reveal the parent source/list/curator that led here.
- **Follow this path for this context**: opt into the visible, bounded relationship path; do not apply it to other contexts automatically.
- **Broaden**: add another source class or one additional relationship hop after explaining what changes.
- **Narrow**: remove a source, category/tag, time range, or hop.
- **Pause**: stop the current query/subscription. State whether any live connection remains.
- **Reset**: remove temporary query terms and chosen sources from the session; separately explain whether saved bookmarks remain.

Source discovery is separate from consequential actions. A result cannot automatically create a relationship, send a message, grant access, make a purchase, change a care plan, or authorize a meaning-bearing crossing. Those actions need their own purpose, permission, and confirmation boundaries.

### E. Close the session cleanly

Show a concise search receipt: the exact context wording, sources, dates, filters, ordering mode, and count returned, along with any source gaps. Let the person save/export the receipt if useful. A receipt describes the query and provenance observed; it does not prove exhaustive coverage or truth.

## 5. Comparative evaluation plan

This section proposes a later evaluation. The companion [`context-first-discovery-walkthrough.html`](context-first-discovery-walkthrough.html) is a static, browser-only prototype with a fictional fixed corpus and matched tasks. **No participant study or effectiveness test has been run.** Fixture labels and scores are interaction checks, not evidence that a result is true, relevant in real life, safe, or effective.

### Research question

For a fixed set of source material and discovery tasks, how do (a) an engagement/recency-ranked feed, (b) forum-style category/tag discovery, and (c) context-first discovery differ in what people find, their ability to trace why it appeared, their effort, the range of sources encountered, interruption, and perceived control?

### Shared material and interfaces

Prepare a finite, fictional or public-domain corpus of approximately 120 items. Keep identical item content, timestamps, source identities, thread references, and source-relationship metadata in all three conditions. Include:

- relevant, partially relevant, and irrelevant items for each task;
- multiple sources and source types, including some sources not on the participant's initial list;
- clearly labeled citations/threads and a small number of broken or incomplete source paths;
- duplicates, near-duplicates, and a few coordinated bursts to test overload/brigading resilience;
- both recent and older items so time-window controls matter; and
- a gold relevance rubric and source-path ground truth, independently reviewed by at least two annotators with disagreements recorded.

Avoid care records, household private material, sensitive personal data, and real participant social graphs. Do not generate a “truth” ground truth by counting agreement; relevance and provenance can be scored without certifying factual correctness.

The three interfaces should expose the same corpus and equivalent source availability:

1. **X-like feed:** one continuous list using a pre-registered, fixed ranking rule (for example, engagement proxy plus recency). Name the rule and freeze it before testing. Include the same query and content but no per-result hidden labels that the other conditions do not get.
2. **Forum-style discovery:** category and tag browsing, topic/thread context, and Latest/Top-style views. Use the same posts and dates. Do not add special search features unavailable in the chosen reference forum pattern.
3. **Proposed context-first:** chosen question/project, date range, explicit sources, visible match/path explanations, finite pages, and narrow/broaden/pause/reset controls. Do not tune it on participant results during the comparison.

The interfaces are test conditions, not a claim that these products exactly reproduce X, Nostr, or every forum. Record implementation differences that might affect the result.

### Matched tasks

Use 4–6 tasks with parallel forms, for example:

1. Find the most useful recent item on a named question and identify why it appeared.
2. Find an older source that changes or qualifies a current discussion.
3. Identify two different source communities with relevant material.
4. Trace a result back through a curator/list/thread path to its original source.
5. Stop seeing a source class that is not useful and explain what changed.
6. Pause discovery and state whether any new material will continue arriving.

Tasks should distinguish “find something relevant” from “decide whether it is true.” Do not ask participants to make consequential decisions from the corpus.

### Procedure

- Use a within-participant comparison only if the task burden is acceptable; otherwise use a balanced between-participant design. Randomize or Latin-square the interface order and rotate parallel task forms to reduce learning and order effects.
- Give each participant the same short orientation and practice task in each condition. Do not teach one interface more deeply than the others.
- Freeze corpus, ranking policy, filters, and interface builds for the entire run. Log query state and interaction events without collecting unnecessary personal data.
- Set a fixed time budget per task and allow participants to stop early. Measure interruptions using identical scripted notifications only in a separate, explicitly disclosed subcondition; otherwise compare default push behavior as a system property and do not manufacture participant interruption.
- Have independent raters, blinded to condition where possible, score relevance and traceability using the pre-registered rubric. Report annotator agreement and adjudication.
- If conducted with people, seek the appropriate ethics/privacy review before recruitment, use informed consent, permit withdrawal, and avoid sensitive or dependent populations for this initial low-stakes usability question.

### Report machine-scored outcomes separately from participant judgments

| Measure | Machine-scored observation | Participant-reported judgment |
|---|---|---|
| **Relevance** | Precision@5/10 and nDCG@10 against the pre-registered graded relevance labels; report per-task and aggregate with uncertainty intervals. | “How useful were the results for your stated question?” rating plus a short explanation. |
| **Traceability** | Share of inspected results for which the participant can correctly identify the source and the recorded path; task success against source-path ground truth. | “Could you tell why this item appeared?” and confidence in that explanation. |
| **Effort** | Time-to-first-relevant-result, completion time, clicks/steps, source switches, and backtracks. Report incomplete tasks, not only successful ones. | Perceived effort and frustration after each condition. |
| **Source range** | Unique source count, source-type count, and distribution across source groups in results actually opened. Do not treat more sources as inherently better. | Whether participants felt they encountered a useful range, and whether any source felt unfamiliar or unwanted. |
| **Interruption** | Count of system-initiated updates/notifications, auto-inserted items, and times a task was displaced by an update. For a quiet query, record zero unsolicited updates as a design property, not as participant success. | “Did the interface interrupt you?” and preference for live updates versus deliberate refresh. |
| **Perceived control** | Whether participants successfully narrowed, broadened, paused, and reset as requested; resulting query state compared with intended state. | Perceived control, confidence in changing sources/time bounds, and confidence they could stop. |

Also record source coverage, missing-item rate, duplicate rate, query-result count, and technical failures. Report them as system/corpus diagnostics rather than user outcomes.

### Confounds and safeguards

- Ranking policy, corpus size, interface polish, search quality, and participant familiarity can dominate the comparison. Freeze and disclose them.
- A gold relevance label is contextual and contestable; report the rubric and disagreements, not only a single score.
- An artificial corpus cannot reproduce live spam, social stakes, language variation, relay inconsistency, evolving forum taxonomies, or the motivations of actual curators.
- A source-count metric can reward noise; compare source range with relevance and participant preference rather than maximizing it.
- Participants may infer that “selected curator” or “signed source” means credible. Ask comprehension questions and monitor trust-as-truth misunderstanding as a safety outcome.
- Do not generalize from a small usability test to population-wide benefits, reduced harm, improved truth, improved wellbeing, or increased trust.
- Keep participant judgments separate from machine-scored measures in the report and in any later product decision. Do not blend them into one composite “discovery quality” score.

## 6. Governance boundaries, risks, and recommended next test

### Governance decisions required before any live connection

These are product boundaries for any later implementation, not a claim that a connector or moderation service exists. A live source must not be connected until its operator, data flow, and source-specific rules can meet them.

1. **Relationship scope:** A source, list, curator, relay, or community is selected only for the named discovery context and query. Selection is not endorsement, agreement, identity proof, permission to contact, or a trust rating. It never carries into another context automatically. Any reusable source preset would require a separate, explicit save action and remain a user-controlled discovery aid.
2. **Context and retention:** Context wording, search terms, selected-source paths, and query state are sensitive by default. Keep them in the active client session only; do not send them to analytics or retain them in a server-side discovery profile or log. Never send the free-text context description. A query may send only the specific search terms or filters the user explicitly approves after seeing what will be sent to each named source; if a source requires more, do not connect it. Clear query state on reset or session close. A user may explicitly export a receipt or save a bookmark locally; neither action authorizes server retention or future reuse. The discovery layer does not persist fetched source bodies. A source operator's own retention is outside this product's control and must be disclosed before connection.
3. **Source eligibility and live behavior:** The first live-source scope, if separately approved, is user-selected public material from individually named sources. No private/tenant source, authenticated account, real care or household record, or background subscription is included. Each query is finite and user-started; live delivery is off. If a source is unreachable or its coverage is unknown, show that limitation rather than treating the result set as complete.
4. **List versions and changes:** For each result reached through a list, retain only the minimum receipt metadata needed to identify the list revision and the observed path (such as a stable list/event identifier, revision time or content digest when available, and the relevant membership edge). Do not retain a full list snapshot or unrelated members. A later list revision affects future queries only; it does not rewrite an earlier receipt. If no stable revision can be observed, label the path unpinned and its reproducibility unknown.
5. **Removal and correction:** A user removing a source or path immediately excludes it from future queries and clears any transient client cache and saved relationship for that context. An explicit source deletion/tombstone or a source operator's removal decision removes the content from future results and transient cache; a minimal receipt may retain the reference and attributed removal status, not the removed body. A missing result or unreachable source alone is not proof of deletion. Corrections create a new attributed state; they do not silently rewrite prior receipts.
6. **Moderation ownership and contest:** The authority that issues a moderation label or enforcement decision—such as a named relay, forum/community moderator, or client—owns that decision; a curator owns a moderation label only when it issued it. The discovery interface may display a label only with its issuing authority, scope, and time when known; it does not create a global “safe,” “false,” “trusted,” or “verified” verdict. A user contests a source decision with its issuer, and may separately report an incorrect discovery display/path to the discovery operator. Any local hide or safety filter is personal to that user and context, is labeled as such, and is not transmitted as a judgment about the source.
7. **Exit:** “Stop” closes the active query/subscription and any connection opened for it. “Remove source” prevents its future use in that context. “Reset/exit” clears the context and its unsaved local state; a locally saved bookmark remains only if the user chose to keep it. An exported receipt is outside the app's control and is not erased by reset. The interface must state that it cannot erase public events, other people's copies, or records held by an upstream source. Where a source requires an authenticated connection, it is out of scope until a separate consent, credential handling, revocation, and deletion review is approved.
8. **Provenance and trust boundary:** Use only precise, evidence-backed labels (for example, “signature matches this event and key,” “retrieved from this relay at this time,” or “listed by this identified list revision”). A valid signature proves integrity relative to a key, not real-world identity, claim truth, consent, or authority. Attribute source-reported, disputed, transformed, missing, or unverified information as such. Unknown or incomplete provenance stays visibly unknown; never infer missing hops or use a bare “verified” badge. Trust remains evidence-specific and purpose-specific, not a property of a source or relationship.

Before a live connection is considered, the product owner must document the named source's operator and moderation/appeal route, retention and deletion limits, version/removal signals, provenance fields, and user exit behavior. If a source cannot support those disclosures, it is not eligible. This does not replace applicable legal, privacy, safety, or security review.

### Main risks

- A “context-first” interface could merely hide a centralized ranking policy behind friendly language.
- A chosen curator can become a de facto authority even without an explicit score.
- Path visualization can create false confidence or social-proof effects.
- Incomplete relay/index coverage can be mistaken for a complete search.
- The act of selecting sources, entering a question, or opening results may itself be sensitive.
- Showing signed attribution without explaining key/person distinction can mislead.
- “Broaden” could expose users to unwanted or unsafe sources if source classes and moderation boundaries are unclear.

### Smallest prototype worth testing

**Prototype built:** [`context-first-discovery-walkthrough.html`](context-first-discovery-walkthrough.html) provides the low-fidelity, static three-condition walkthrough. Its 18 fictional items are shared across a ranked feed, topic/forum view, and context-first view; six identical tasks exercise result discovery, source paths, narrowing, broadening, pausing, and reset. It records machine-scored interactions separately from optional participant ratings and notes, and offers an explicit local JSON download. It has no backend search, relay connection, account storage, analytics, or live notifications.

This prototype can support a facilitated walkthrough of whether people understand result explanations and can operate context controls. It does not itself establish participant comprehension, real-world relevance, safety, trust, reduced interruption, or effectiveness. The fixture's match labels and source paths are authored for this interaction test; they are not independent ground truth. Before a participant study, review and freeze a study rubric, assess task order and accessibility, and obtain appropriate ethics/privacy review. The governance decisions above are prerequisites, not evidence of implementation or permission to connect a live source. Resolve source-specific disclosure, privacy, moderation, ownership, and exit questions before recruiting participants or connecting any live source.
## Source register

All remote sources below were retrieved on **2026-12-04** unless a publication date is stated. NIP links point to the living `master` branch; future use should pin a commit or specification snapshot. Client repositories and forum documentation can change; no binary client release or deployed relay was independently audited for this proposal.

- NIP-01, Basic protocol flow: <https://github.com/nostr-protocol/nips/blob/master/01.md>
- NIP-02, Follow List: <https://github.com/nostr-protocol/nips/blob/master/02.md>
- NIP-10, Text Notes and Threads: <https://github.com/nostr-protocol/nips/blob/master/10.md>
- NIP-42, Authentication of clients to relays: <https://github.com/nostr-protocol/nips/blob/master/42.md>
- NIP-50, Search Capability: <https://github.com/nostr-protocol/nips/blob/master/50.md>
- NIP-51, Lists: <https://github.com/nostr-protocol/nips/blob/master/51.md>
- NIP-56, Reporting: <https://github.com/nostr-protocol/nips/blob/master/56.md>
- NIP-65, Relay List Metadata: <https://github.com/nostr-protocol/nips/blob/master/65.md>
- NIP-72, Moderated Communities: <https://github.com/nostr-protocol/nips/blob/master/72.md>
- Damus repository README / Getting Started: <https://github.com/damus-io/damus>
- noStrudel repository README: <https://github.com/hzrd149/nostrudel>
- Discourse, “Understanding Discourse for new users” (published 2018-09-07; later edits observed): <https://meta.discourse.org/t/understanding-discourse-for-new-users/96331>

## Explicit exclusions

This work is research/design only. It does not change production code, schemas, relays, clients, deployments, or source-selection behavior. It does not build the prototype or run a human-participant study. It does not use Resonant Field Simulation outputs as evidence and makes no neuroscience, consciousness, or biological claims.
