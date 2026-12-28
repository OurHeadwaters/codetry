# CODETRY Content Studio

An offline-first, open-source music and content mixer that runs entirely in your browser.

Live app: **<https://codetry.ca>**

- **Free and open source** — code is MIT licensed (`LICENSE`).
- **Private by default** — your tracks, mixes, artwork, and drafts live in your browser's IndexedDB. There is no account, no sign-in, no backend database, no analytics, and no third-party tracking, font, or CDN requests.
- **Installable PWA** — install CODETRY on desktop or mobile from your browser, and keep using it offline after the first visit.
- **Yours to move** — export your library (or a selection of tracks) as a ZIP backup and restore it on another device or browser.

## What you can do

- **Remix local audio and video** — import MP3s and MP4s from your device, layer tracks over an instrumental, trim soundbites, set volumes, and export mixed audio.
- **Make video montages and cover videos** — sequence MP4 clips with a chosen soundtrack and audio mix modes, or render cover-art title videos locally using `ffmpeg.wasm` (bundled and served from the same origin, cached on first use).
- **Play and stream the bundled songs** — the default library streams from this site's own `/default-songs/` folder. Nothing is downloaded into IndexedDB until you choose to save or mix a track.
- **Build a workout playlist** — toggle tracks in and out of the playlist and play them in order.
- **Back up and restore** — download a full or selected-track ZIP archive, preview its contents, and restore without overwriting tracks you already have. Archive filenames (`aquifer-backup-*.zip`) and format identifiers are kept stable for compatibility.

## Privacy and how data works

- All working state (tracks, mixes, mixer drafts) is stored locally in IndexedDB on your device.
- Clearing your browser's site data removes the local workspace. **Keep a ZIP backup somewhere you control.**
- Settings → **Clear local data** removes locally saved tracks, mixes, recovery copies, and failed-upload retry entries, and sets the default-song seed flag so bundled songs are **not** added back.
- Default songs seed **metadata only** on a pristine (never-used, non-cleared) library, guarded by the `localStorage` key `aquifer-content-default-songs-seeded-v1`. Deleting individual tracks never causes them to re-seed. The manifest is only fetched if that flag is unset and local songs exist to seed into an empty library.
- Bundled default media streams from the hosting origin and is runtime-cached by the Service Worker (CacheFirst with HTTP Range support) as you play it. Your own imported files are never uploaded by this app.

## Run it locally

Requirements: **Node.js >= 22.18** and **pnpm 10**.

```bash
pnpm install
pnpm dev
```

The dev server binds to `http://127.0.0.1:4173` by default (set `PORT` to change it).

### Type-check, test, and build

```bash
pnpm run typecheck
pnpm test
pnpm run build
```

- `pnpm test` runs the unit suites with Node's built-in test runner, TypeScript type-stripping, `fake-indexeddb`, and JSDOM (forcing `NODE_ENV=development` so React's `act()` is available).
- `pnpm run build` writes the static site to **`dist/public/`** and runs `scripts/post-build.mjs`, which copies `index.html` to `404.html` for SPA deep-link fallback on static hosts.
- `pnpm run preview` serves the production build locally.

## Deploying to GitHub Pages (custom domain)

`dist/public/` is a self-contained static site:

- `CNAME` contains `codetry.ca` and `.nojekyll` disables Jekyll processing.
- `404.html` is an exact copy of `index.html` so direct visits to `/settings` work on GitHub Pages.
- `base` is `/` (`BASE_PATH=/` by default). If you fork and host under `https://<user>.github.io/<repo>/`, build with `BASE_PATH=/<repo>/` and update `public/CNAME` (or remove it).

To publish to the `gh-pages` branch:

1. Build: `pnpm run build`.
2. Publish the **contents** of `dist/public/` to the root of a `gh-pages` branch (orphan branch with no history shared with source, or updated force-with-lease on `gh-pages` only).
3. In GitHub → **Settings → Pages**, choose **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`.
4. Set the custom domain to `codetry.ca` and enable **Enforce HTTPS** once the certificate is issued.

DNS at your registrar (keeping your existing nameservers): point four `A` records for `@` to GitHub Pages (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and optionally a `CNAME` for `www` to `<github-username>.github.io`.

## Licenses

- **Application source code:** MIT — Copyright (c) 2026 Bobbie Parr. See [`LICENSE`](LICENSE).
- **Doctrine texts:** CC BY 4.0 — Copyright (c) 2026 Bobbie Parr, attribution **Bobbie Parr (Headwaters)**. Readable and searchable directly on the app site at **[codetry.ca/doctrine/](https://codetry.ca/doctrine/)** (linked from the app sidebar) and downloadable there as `codetry-doctrine-cc-by-4.0.zip` or individually as Markdown, in addition to the project's GitHub Releases page. The doctrine corpus is not required to run the mixer.
  - Static reader pages live in `public/doctrine/` (`raw/` holds the unmodified source files, `codetry-doctrine-cc-by-4.0.zip` holds the release ZIP). To regenerate the HTML reader and search index after editing files in `public/doctrine/raw/`, run `node scripts/build-doctrine-site.mjs` (`marked` devDependency).
  - The app Service Worker caches visited `/doctrine/` pages for offline reading (`NetworkFirst`) and excludes them from SPA `index.html` fallback so doctrine URLs never open the Mixer shell.
- **Bundled songs and videos** in `public/default-songs/`: CC BY 4.0 — Copyright (c) 2026 Bobbie Parr, attribution **Bobbie Parr (Headwaters)**, except where a track's metadata states otherwise.
- **Self-hosted fonts** (DM Mono, DM Sans, Instrument Serif): SIL Open Font License 1.1. Full license texts are shipped in [`public/font-licenses.txt`](public/font-licenses.txt).
- **Third-party runtime libraries:** React, Wouter, Lucide, Tailwind CSS, `fflate`, Vite, Workbox/`vite-plugin-pwa` (MIT or compatible open-source licenses); `@ffmpeg/ffmpeg` (MIT) and `@ffmpeg/core` (GPL-2.0-or-later, FFmpeg contributors), which execute locally in the user's browser for media rendering.

## Prior art and thanks

Freedom Cell's public work on sovereignty and independent infrastructure — including **John Bush**, **Derek Broze**, and **Above Par Solutions** — is credited as prior art and inspiration for local-first, self-owned tooling. CODETRY is an independent project and is not affiliated with, sponsored by, or endorsed by Freedom Cell, John Bush, Derek Broze, or Above Par Solutions.
