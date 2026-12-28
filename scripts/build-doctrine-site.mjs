import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

// Builds a static, offline-cacheable HTML reader for the CC BY 4.0 doctrine corpus
// from public/doctrine/raw/ into public/doctrine/. Zero client-side dependencies:
// every page is plain HTML + one shared local stylesheet.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const doctrineDir = path.join(root, 'public', 'doctrine');
const rawDir = path.join(doctrineDir, 'raw');
const zipFileName = 'codetry-doctrine-cc-by-4.0.zip';

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function decodeSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function createSlugger() {
  const seen = new Map();
  return (text) => {
    const base = text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s+/g, '-') || 'section';
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

function stripInlineMarkdown(text) {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function firstHeadingInfo(markdown, relPath) {
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let firstNonEmptyIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line) || /^\s*~~~/.test(line)) inFence = !inFence;
    if (inFence) continue;
    if (!line.trim()) continue;
    if (firstNonEmptyIndex === -1) firstNonEmptyIndex = i;
    const m = line.match(/^#\s+(.+?)\s*#*\s*$/);
    if (m) {
      const isLeading = i === firstNonEmptyIndex;
      return { title: stripInlineMarkdown(m[1]), lineIndex: i, isLeading };
    }
    break;
  }
  const fallback = path.posix
    .basename(relPath)
    .replace(/\.(md|txt)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { title: fallback, lineIndex: -1, isLeading: false };
}

function buildExcerpt(markdown, title) {
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  const candidates = [];
  for (const line of lines) {
    if (/^\s*```/.test(line) || /^\s*~~~/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const trimmed = line.trim();
    if (!trimmed || /^#{1,6}\s/.test(trimmed) || /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) continue;
    const clean = stripInlineMarkdown(trimmed.replace(/^>\s?/, ''));
    if (!clean || clean === title) continue;
    const isMetaBadge = /^(Prepared|Status|Version|Date|Run date|Run type|Protocol|License|Copyright|Evidence label|Author working review)\b/i.test(clean);
    if (isMetaBadge) {
      candidates.push(clean);
      continue;
    }
    candidates.unshift(clean);
    break;
  }
  const text = candidates[0] || title;
  return text.length > 210 ? `${text.slice(0, 207).replace(/\s+\S*$/, '')}…` : text;
}

function plainTextForSearch(markdown) {
  return markdown
    .replace(/```[^\n]*\n([\s\S]*?)```/g, ' $1 ')
    .replace(/`([^`]*)`/g, ' $1 ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#*_~>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Ordered collection metadata keyed by exact archive directory.
const COLLECTIONS = [
  {
    key: '(root)',
    label: 'License & provenance — start here',
    blurb: 'Read this first: exact CC BY 4.0 scope, required attribution (Bobbie Parr (Headwaters)), provenance, and license terms.',
  },
  {
    key: 'deliverables',
    label: 'Deliverables & plain-language syntheses',
    blurb: 'Plain-language overviews and research digests written to be read without specialist background.',
  },
  {
    key: 'shared/foundations',
    label: 'Foundations',
    blurb: 'Core conceptual foundations of Codetry and the Headwaters knowledge work.',
  },
  {
    key: 'shared/foundations/formal',
    label: 'Formal foundations',
    blurb: 'Formal papers, conjectures, boundary conditions, and mathematical working notes.',
  },
  {
    key: 'shared',
    label: 'Shared frameworks & path notes',
    blurb: 'Shared prompts, frameworks, and foundational path texts.',
  },
  {
    key: 'docs',
    label: 'Doctrine papers & working notes',
    blurb: 'The main body of Codetry doctrine papers, designs, paradoxes, and working conjectures.',
  },
  {
    key: 'docs/research',
    label: 'Doctrine research reviews',
    blurb: 'Cross-repository review reconciliations and research notes.',
  },
  {
    key: 'deliverables/organizational-individuation-research-companion',
    label: 'Organizational individuation companion',
    blurb: 'Research companion outlines, empirical-test notes, and falsifiability boundaries.',
  },
  {
    key: 'research',
    label: 'Research & boundary maps',
    blurb: 'Source-backed research maps connecting Codetry concepts to external literature.',
  },
  {
    key: 'research/dual-track-safety-benchmark',
    label: 'Dual-track safety benchmark',
    blurb: 'Protocols, preflight notes, and deterministic synthetic benchmark reports.',
  },
  {
    key: 'research/quantum-leap',
    label: 'Quantum leap notes',
    blurb: 'Notes on quantum framing and cross-domain analogies, with scope limits stated inline.',
  },
  {
    key: 'research/tychoscope-wave-energy-map',
    label: 'Tychoscope wave-energy map',
    blurb: 'Source mapping notes for wave and energy analogies.',
  },
  {
    key: 'exports/codetry-nostrhub-successor/architecture',
    label: 'NostrHub successor architecture',
    blurb: 'Architecture summaries describing community-reading and stewardship surfaces.',
  },
];

const COLLECTION_MAP = new Map(COLLECTIONS.map((c) => [c.key, c]));

function collectionKeyFor(relPath) {
  const dir = path.posix.dirname(relPath);
  if (dir === '.' || COLLECTION_MAP.has(dir)) return dir === '.' ? '(root)' : dir;
  // Fallback for any nested file not explicitly listed: nearest known ancestor or top folder.
  const parts = dir.split('/');
  for (let len = parts.length - 1; len >= 1; len--) {
    const candidate = parts.slice(0, len).join('/');
    if (COLLECTION_MAP.has(candidate)) return candidate;
  }
  return parts[0];
}

function collectionLabelFor(key) {
  return COLLECTION_MAP.get(key)?.label || key;
}

function collectionBlurbFor(key) {
  return COLLECTION_MAP.get(key)?.blurb || '';
}

const rawFiles = walk(rawDir)
  .map((f) => toPosix(path.relative(rawDir, f)))
  .sort((a, b) => a.localeCompare(b));

if (rawFiles.length === 0) {
  throw new Error(`No files found in ${rawDir}`);
}

const rawSet = new Set(rawFiles);

function htmlPathForRaw(relPath) {
  if (relPath === 'LICENSE') return 'LICENSE.html';
  if (relPath.toLowerCase().endsWith('.md')) return `${relPath.slice(0, -3)}.html`;
  return `${relPath}.html`;
}

const htmlPathOwners = new Map();
for (const rel of rawFiles) {
  const hp = htmlPathForRaw(rel);
  if (htmlPathOwners.has(hp)) throw new Error(`HTML output collision: ${hp}`);
  htmlPathOwners.set(hp, rel);
}

function relUrl(fromHtmlRelPath, toDoctrineRelPath) {
  const fromDir = path.posix.dirname(fromHtmlRelPath);
  let rel = path.posix.relative(fromDir === '.' ? '' : fromDir, toDoctrineRelPath);
  if (!rel.startsWith('.')) rel = `./${rel}`;
  // './index.html' is nicer as 'index.html' when in the same directory.
  return rel.replace(/^\.\//, '');
}

// Resolves a Markdown link href to either an internal HTML target, an external URL,
// an in-page anchor, or an unresolved repository reference outside the corpus.
function resolveDocHref(href, docRelRawPath) {
  const trimmed = String(href || '').trim();
  if (!trimmed) return { type: 'unresolved' };
  if (trimmed.startsWith('#')) return { type: 'anchor', href: trimmed };
  if (/^mailto:/i.test(trimmed)) return { type: 'external', href: trimmed };
  if (/^https?:\/\//i.test(trimmed)) return { type: 'external', href: trimmed };

  const hashIndex = trimmed.indexOf('#');
  const rawPathPart = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed;
  const hashPart = hashIndex >= 0 ? trimmed.slice(hashIndex) : '';

  // Map legacy internal reader routes (/suite/<slug>) to corpus docs where present.
  if (rawPathPart.startsWith('/suite/')) {
    const slug = rawPathPart.slice('/suite/'.length).replace(/\/+$/, '');
    const candidate = `docs/${slug}.md`;
    if (slug && rawSet.has(candidate)) {
      return { type: 'internal', targetRaw: candidate, hash: hashPart };
    }
    return { type: 'unresolved' };
  }

  if (rawPathPart.startsWith('/')) return { type: 'unresolved' };
  const dir = path.posix.dirname(docRelRawPath);
  const cleanPart = decodeSafe(rawPathPart.split('?')[0]);
  const resolved = path.posix.normalize(path.posix.join(dir === '.' ? '' : dir, cleanPart));

  const candidates = [resolved, `${resolved}.md`, `${resolved}/index.md`];
  for (const c of candidates) {
    if (rawSet.has(c)) return { type: 'internal', targetRaw: c, hash: hashPart };
  }
  return { type: 'unresolved' };
}

function sanitizeRawHtml(rawHtml) {
  if (/<\/?(video|source)\b/i.test(rawHtml)) {
    const srcMatch = rawHtml.match(/<source[^>]*\bsrc="([^"]+)"/i);
    const src = srcMatch ? srcMatch[1] : '';
    const safeLink = /^https?:\/\//i.test(src)
      ? `<p><a href="${escapeAttr(src)}" target="_blank" rel="noopener noreferrer">Open referenced external video ↗</a></p>`
      : src
        ? `<p><code>${escapeHtml(src)}</code></p>`
        : '';
    return `<aside class="external-video-note"><strong>External video reference (not bundled)</strong><p>This document references a video on an external platform. Nothing third-party is embedded or loaded automatically on this page.</p>${safeLink}</aside>`;
  }
  // Escape all other raw HTML so document text renders safely with zero executable markup.
  return escapeHtml(rawHtml).replace(/\n/g, '<br>\n');
}

function renderMarkdownToHtml(markdown, docRelRawPath, htmlRelPath) {
  const headings = [];
  const slugger = createSlugger();
  let leadingH1Stripped = false;

  const lines = markdown.split(/\r?\n/);
  const titleInfo = firstHeadingInfo(markdown, docRelRawPath);
  if (titleInfo.isLeading && titleInfo.lineIndex >= 0) {
    lines.splice(titleInfo.lineIndex, 1);
    leadingH1Stripped = true;
  }
  const bodyMd = lines.join('\n');

  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading(token) {
        const inner = this.parser.parseInline(token.tokens);
        const plain = stripInlineMarkdown(token.text);
        const id = slugger(plain);
        if (token.depth >= 2 && token.depth <= 4) {
          headings.push({ depth: token.depth, id, text: plain });
        }
        return `<h${token.depth} id="${escapeAttr(id)}">${inner}<a class="heading-anchor" href="#${escapeAttr(id)}" aria-label="Link to this section">#</a></h${token.depth}>\n`;
      },
      link(token) {
        const inner = this.parser.parseInline(token.tokens);
        const resolved = resolveDocHref(token.href, docRelRawPath);
        if (resolved.type === 'external') {
          return `<a class="ext-link" href="${escapeAttr(resolved.href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
        }
        if (resolved.type === 'anchor') {
          return `<a href="${escapeAttr(resolved.href)}">${inner}</a>`;
        }
        if (resolved.type === 'internal') {
          const targetHtml = htmlPathForRaw(resolved.targetRaw);
          const url = relUrl(htmlRelPath, targetHtml) + resolved.hash;
          return `<a href="${escapeAttr(url)}">${inner}</a>`;
        }
        return `<code class="doc-path-ref" title="${escapeAttr(`Referenced path or route outside the CC BY 4.0 corpus: ${token.href}`)}">${inner}</code>`;
      },
      html(token) {
        return sanitizeRawHtml(token.text);
      },
    },
  });

  let html = marked.parse(bodyMd);
  html = html.replace(/<table>[\s\S]*?<\/table>/g, (m) => `<div class="table-wrap">${m}</div>`);

  return { html, headings, titleInfo, leadingH1Stripped };
}

const docs = [];
for (const rel of rawFiles) {
  const rawAbs = path.join(rawDir, ...rel.split('/'));
  const buf = fs.readFileSync(rawAbs);
  const text = buf.toString('utf8');
  const sizeBytes = buf.length;
  const isMarkdown = rel.toLowerCase().endsWith('.md');
  const htmlRel = htmlPathForRaw(rel);
  const cKey = collectionKeyFor(rel);
  const info = firstHeadingInfo(text, rel);

  if (isMarkdown) {
    const { html, headings } = renderMarkdownToHtml(text, rel, htmlRel);
    const excerpt = buildExcerpt(text, info.title);
    const searchBody = plainTextForSearch(text);
    const words = searchBody ? searchBody.split(' ').length : 0;
    docs.push({
      rel,
      htmlRel,
      title: info.title,
      collection: cKey,
      collectionLabel: collectionLabelFor(cKey),
      sizeBytes,
      isMarkdown,
      html: htmlBodyWrap(html),
      headings,
      excerpt,
      searchBody,
      words,
    });
  } else {
    const isLicense = rel === 'LICENSE';
    const title = isLicense
      ? 'Creative Commons Attribution 4.0 — License Notice'
      : info.title;
    const plain = text.trim();
    const preHtml = `<pre class="plain-text">${escapeHtml(plain)}</pre>`;
    const excerpt = plain.replace(/\s+/g, ' ').slice(0, 200);
    docs.push({
      rel,
      htmlRel,
      title,
      collection: cKey,
      collectionLabel: collectionLabelFor(cKey),
      sizeBytes,
      isMarkdown: false,
      html: preHtml,
      headings: [],
      excerpt,
      searchBody: plain.replace(/\s+/g, ' '),
      words: plain ? plain.split(/\s+/).length : 0,
    });
  }
}

function htmlBodyWrap(inner) {
  return inner;
}

// Order collections in curated reading order, then any remaining keys alphabetically.
const presentKeys = [...new Set(docs.map((d) => d.collection))];
const orderedCollectionKeys = [
  ...COLLECTIONS.map((c) => c.key).filter((k) => presentKeys.includes(k)),
  ...presentKeys.filter((k) => !COLLECTIONS.some((c) => c.key === k)).sort(),
];

const byCollection = new Map();
for (const key of orderedCollectionKeys) {
  const list = docs
    .filter((d) => d.collection === key)
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  byCollection.set(key, list);
}

const orderedDocs = orderedCollectionKeys.flatMap((k) => byCollection.get(k));
const orderedIndexByRel = new Map(orderedDocs.map((d, i) => [d.rel, i]));

const licenseNoticeDoc = docs.find((d) => d.rel === 'PUBLIC-LICENSE-NOTICE.md');
const zipAbs = path.join(doctrineDir, zipFileName);
const zipSize = fs.statSync(zipAbs).size;
const zipSha256 = crypto.createHash('sha256').update(fs.readFileSync(zipAbs)).digest('hex');

// ---------------- Stylesheet ----------------

const STYLE_CSS = `:root {
  --bg: #f7f5ee;
  --surface: #fffdf8;
  --surface-alt: #efeee5;
  --ink: #1d2f29;
  --ink-soft: #465b52;
  --ink-muted: #6d7f76;
  --forest: #213b35;
  --forest-2: #315149;
  --accent: #b46f43;
  --accent-soft: #f4e5da;
  --border: #deded2;
  --border-strong: #c8cbbd;
  --code-bg: #1b2f29;
  --code-ink: #eef2e9;
  --serif: Georgia, 'Times New Roman', serif;
  --sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 76px; }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--sans); line-height: 1.65; -webkit-font-smoothing: antialiased; }
a { color: var(--forest-2); text-decoration-thickness: 1px; text-underline-offset: 3px; }
a:hover { color: var(--accent); }
code { font-family: var(--mono); font-size: 0.88em; background: var(--surface-alt); border-radius: 4px; padding: 0.12em 0.36em; }

.topbar { position: sticky; top: 0; z-index: 30; background: rgba(33, 59, 53, 0.98); color: #eef0e6; border-bottom: 1px solid #355249; backdrop-filter: blur(8px); }
.topbar-inner { max-width: 1360px; margin: 0 auto; padding: 11px 24px; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.topbar-brand { color: #fffdf5; font-weight: 700; letter-spacing: 0.08em; font-size: 13px; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; }
.topbar-brand span.mark { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #d9a37d; }
.topbar-crumb { color: #b9cbbf; font-size: 12.5px; text-decoration: none; }
.topbar-crumb:hover { color: #fff; }
.topbar-actions { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; border-radius: 8px; padding: 8px 13px; font-size: 12.5px; font-weight: 600; text-decoration: none; border: 1px solid transparent; line-height: 1.3; cursor: pointer; font-family: var(--sans); }
.btn-small { padding: 6px 11px; font-size: 12px; }
.btn-on-dark { background: rgba(255,255,255,0.08); color: #f4f5ee; border-color: rgba(255,255,255,0.18); }
.btn-on-dark:hover { background: rgba(255,255,255,0.16); color: #fff; }
.btn-primary { background: var(--forest); color: #fffdf7; }
.btn-primary:hover { background: var(--forest-2); color: #fff; }
.btn-accent { background: var(--accent); color: #fff; }
.btn-accent:hover { background: #9c5b32; color: #fff; }
.btn-outline { background: var(--surface); color: var(--forest); border-color: var(--border-strong); }
.btn-outline:hover { background: var(--surface-alt); color: var(--forest); }

.wrap { max-width: 1360px; margin: 0 auto; padding: 0 24px; }

/* Landing page */
.hero { padding: 46px 0 26px; }
.eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent); font-weight: 600; margin: 0 0 12px; }
h1.hero-title { font-family: var(--serif); font-weight: 400; font-size: clamp(36px, 5vw, 58px); line-height: 1.06; letter-spacing: -0.015em; margin: 0 0 16px; color: var(--ink); max-width: 900px; }
.hero-lead { font-size: 17px; color: var(--ink-soft); max-width: 820px; margin: 0 0 22px; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 24px; }
.hero-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin: 0 0 26px; }
.info-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 17px 19px; }
.info-card h3 { margin: 0 0 6px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--ink-muted); font-family: var(--sans); font-weight: 700; }
.info-card p { margin: 0; font-size: 13.5px; color: var(--ink-soft); line-height: 1.55; }
.info-card p + p { margin-top: 8px; }
.hash-line { font-family: var(--mono); font-size: 11px; word-break: break-all; color: var(--ink-muted); margin-top: 6px !important; }

.pill-bar { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 24px; }
.pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: 12px; color: var(--ink-soft); text-decoration: none; }
.pill:hover { border-color: var(--accent); color: var(--ink); background: #fff; }
.pill-count { font-family: var(--mono); font-size: 10.5px; color: var(--ink-muted); }

.search-panel { position: sticky; top: 55px; z-index: 20; background: rgba(247,245,238,0.96); backdrop-filter: blur(8px); padding: 14px 0 12px; border-bottom: 1px solid var(--border); margin-bottom: 26px; }
.search-row { display: flex; gap: 10px; align-items: center; }
.search-input { flex: 1; width: 100%; font: inherit; font-size: 15px; padding: 12px 16px; border-radius: 10px; border: 1px solid var(--border-strong); background: var(--surface); color: var(--ink); outline: none; }
.search-input:focus { border-color: var(--forest-2); box-shadow: 0 0 0 3px rgba(49,81,73,0.12); }
.search-status { font-size: 12.5px; color: var(--ink-muted); margin: 8px 2px 0; min-height: 1.2em; }

.collection { margin: 0 0 40px; scroll-margin-top: 145px; }
.collection-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--border-strong); padding-bottom: 10px; margin-bottom: 8px; }
.collection-head h2 { font-family: var(--serif); font-weight: 400; font-size: 29px; margin: 0; color: var(--ink); }
.collection-count { font-family: var(--mono); font-size: 12px; color: var(--accent); background: var(--accent-soft); padding: 2px 9px; border-radius: 999px; }
.collection-blurb { margin: 0 0 16px; color: var(--ink-soft); font-size: 14px; max-width: 840px; }
.doc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 12px; }
.doc-card { background: var(--surface); border: 1px solid var(--border); border-radius: 11px; padding: 15px 17px; display: flex; flex-direction: column; gap: 7px; transition: border-color .15s, transform .15s; }
.doc-card:hover { border-color: var(--border-strong); }
.doc-card-title { font-size: 15px; font-weight: 650; line-height: 1.38; text-decoration: none; color: var(--ink); }
.doc-card-title:hover { color: var(--accent); }
.doc-card-excerpt { margin: 0; font-size: 13px; line-height: 1.52; color: var(--ink-soft); }
.doc-card-meta { margin-top: auto; padding-top: 5px; font-family: var(--mono); font-size: 10.5px; color: var(--ink-muted); display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
mark { background: #f8e3a8; color: var(--ink); padding: 0 2px; border-radius: 2px; }

/* Reader page */
.reader-layout { display: grid; grid-template-columns: 290px minmax(0, 1fr); gap: 36px; max-width: 1360px; margin: 0 auto; padding: 26px 24px 80px; }
.reader-sidebar { position: sticky; top: 78px; align-self: start; max-height: calc(100vh - 100px); display: flex; flex-direction: column; gap: 10px; }
.sidebar-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.sidebar-kicker { font-family: var(--mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--ink-muted); margin-bottom: 4px; }
.sidebar-title { font-size: 13.5px; font-weight: 650; color: var(--ink); margin: 0 0 10px; line-height: 1.35; }
.sidebar-filter { width: 100%; font: inherit; font-size: 12.5px; padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border-strong); background: var(--bg); margin-bottom: 8px; outline: none; }
.sidebar-filter:focus { border-color: var(--forest-2); }
.sidebar-list { overflow-y: auto; display: flex; flex-direction: column; gap: 1px; margin: 0 -6px; padding: 0 6px; }
.sidebar-list a { display: block; font-size: 12.5px; line-height: 1.38; padding: 6px 8px; border-radius: 6px; color: var(--ink-soft); text-decoration: none; }
.sidebar-list a:hover { background: var(--surface-alt); color: var(--ink); }
.sidebar-list a.active { background: var(--forest); color: #fff; font-weight: 600; }
.sidebar-links { display: flex; flex-direction: column; gap: 6px; }
.sidebar-links a { font-size: 12.5px; color: var(--ink-soft); text-decoration: none; }
.sidebar-links a:hover { color: var(--accent); }

.reader-main { min-width: 0; max-width: 900px; }
.breadcrumbs { font-size: 12.5px; color: var(--ink-muted); margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.breadcrumbs a { color: var(--ink-soft); text-decoration: none; }
.breadcrumbs a:hover { color: var(--accent); }
.article-head { margin-bottom: 26px; padding-bottom: 22px; border-bottom: 1px solid var(--border-strong); }
.article-head h1 { font-family: var(--serif); font-weight: 400; font-size: clamp(31px, 3.8vw, 45px); line-height: 1.12; letter-spacing: -0.01em; margin: 0 0 14px; color: var(--ink); }
.article-meta { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12px; color: var(--ink-muted); align-items: center; }
.article-meta code { background: transparent; padding: 0; font-size: 11.5px; color: var(--ink-muted); }
.badge-cc { display: inline-block; background: var(--accent-soft); color: #8a4f28; font-family: var(--mono); font-size: 10.5px; padding: 2px 8px; border-radius: 999px; font-weight: 600; }
.article-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }

.toc { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 12px 18px; margin: 0 0 28px; font-size: 13.5px; }
.toc summary { cursor: pointer; font-weight: 650; color: var(--forest); }
.toc ul { list-style: none; padding-left: 0; margin: 10px 0 2px; display: grid; gap: 4px; }
.toc ul ul { padding-left: 18px; margin: 4px 0; }
.toc a { color: var(--ink-soft); text-decoration: none; }
.toc a:hover { color: var(--accent); text-decoration: underline; }

.doc-body { font-size: 16.5px; line-height: 1.74; color: var(--ink); }
.doc-body > :first-child { margin-top: 0; }
.doc-body h2 { font-family: var(--serif); font-weight: 400; font-size: 31px; line-height: 1.2; margin: 2em 0 0.65em; padding-top: 8px; border-top: 1px solid var(--border); color: var(--ink); }
.doc-body h2:first-of-type { border-top: 0; padding-top: 0; }
.doc-body h3 { font-size: 21px; font-weight: 650; line-height: 1.3; margin: 1.7em 0 0.5em; color: var(--ink); }
.doc-body h4 { font-size: 17px; font-weight: 700; margin: 1.5em 0 0.4em; color: var(--ink-soft); }
.doc-body h5, .doc-body h6 { font-size: 15.5px; font-weight: 700; margin: 1.4em 0 0.4em; color: var(--ink-soft); }
.heading-anchor { opacity: 0; margin-left: 8px; font-family: var(--mono); font-size: 0.7em; text-decoration: none; color: var(--ink-muted); }
h2:hover .heading-anchor, h3:hover .heading-anchor, h4:hover .heading-anchor { opacity: 1; }
.doc-body p { margin: 0 0 1.15em; }
.doc-body ul, .doc-body ol { margin: 0 0 1.2em; padding-left: 1.5em; }
.doc-body li { margin-bottom: 0.32em; }
.doc-body li > ul, .doc-body li > ol { margin-top: 0.35em; margin-bottom: 0.2em; }
.doc-body blockquote { margin: 1.4em 0; padding: 10px 20px; border-left: 4px solid var(--accent); background: var(--surface); border-radius: 0 10px 10px 0; color: var(--ink-soft); }
.doc-body blockquote p:last-child { margin-bottom: 0; }
.doc-body a { color: #24594b; font-weight: 500; }
.doc-body a:hover { color: var(--accent); }
.doc-body a.ext-link::after { content: ' ↗'; font-size: 0.8em; color: var(--ink-muted); font-weight: 400; }
.doc-body pre:not(.plain-text) { background: var(--code-bg); color: var(--code-ink); padding: 17px 20px; border-radius: 11px; overflow-x: auto; font-size: 13.5px; line-height: 1.6; margin: 1.4em 0; }
.doc-body pre code { background: transparent; color: inherit; padding: 0; font-size: inherit; border-radius: 0; }
.doc-body code { background: #ebeae0; color: #213b35; padding: 0.14em 0.38em; }
.doc-body pre code { background: transparent; color: inherit; padding: 0; }
.doc-body code.doc-path-ref { background: #f1f0e8; color: #52645c; font-weight: 400; border-bottom: 1px dashed #a9b5ad; border-radius: 3px; cursor: help; }
.doc-body hr { border: 0; border-top: 1px solid var(--border-strong); margin: 2.2em 0; }
.table-wrap { overflow-x: auto; margin: 1.5em 0; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.doc-body table { border-collapse: collapse; width: 100%; font-size: 14px; line-height: 1.5; margin: 0; }
.doc-body th, .doc-body td { border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); padding: 9px 13px; text-align: left; vertical-align: top; }
.doc-body th:last-child, .doc-body td:last-child { border-right: 0; }
.doc-body tr:last-child td { border-bottom: 0; }
.doc-body th { background: var(--surface-alt); font-weight: 650; color: var(--ink); }
.doc-body img { max-width: 100%; height: auto; border-radius: 8px; }
pre.plain-text { background: var(--surface); border: 1px solid var(--border); color: var(--ink); border-radius: 12px; padding: 22px 24px; white-space: pre-wrap; word-break: break-word; font-family: var(--mono); font-size: 13.5px; line-height: 1.65; overflow-wrap: anywhere; }
.external-video-note { background: var(--surface); border: 1px solid var(--border-strong); border-left: 4px solid var(--forest-2); border-radius: 10px; padding: 14px 18px; margin: 1.4em 0; font-size: 14px; }
.external-video-note p { margin: 6px 0; font-size: 14px; }

.prev-next { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 42px 0 28px; }
.pn-card { background: var(--surface); border: 1px solid var(--border); border-radius: 11px; padding: 14px 17px; text-decoration: none; color: var(--ink); display: flex; flex-direction: column; gap: 4px; }
.pn-card:hover { border-color: var(--accent); }
.pn-kicker { font-family: var(--mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--ink-muted); }
.pn-title { font-size: 14px; font-weight: 600; line-height: 1.35; }
.pn-card.next { text-align: right; }

.license-footer { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px 20px; font-size: 13px; color: var(--ink-soft); line-height: 1.6; }
.license-footer p { margin: 0 0 6px; }
.license-footer p:last-child { margin-bottom: 0; }

.page-footer { border-top: 1px solid var(--border); margin-top: 40px; padding: 24px 0 40px; font-size: 12.5px; color: var(--ink-muted); }
.page-footer .wrap { display: flex; flex-wrap: wrap; gap: 10px 22px; justify-content: space-between; align-items: center; }
.page-footer a { color: var(--ink-soft); }

@media (max-width: 980px) {
  .reader-layout { grid-template-columns: minmax(0, 1fr); gap: 20px; padding-top: 18px; }
  .reader-sidebar { position: static; max-height: none; }
  .reader-sidebar .sidebar-card.list-card { order: 2; }
  .sidebar-list { max-height: 240px; }
  .search-panel { position: static; }
  .doc-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 600px) {
  .wrap, .reader-layout { padding-left: 16px; padding-right: 16px; }
  .topbar-inner { padding: 10px 16px; gap: 8px; }
  .topbar-crumb { display: none; }
  .hero { padding-top: 28px; }
  .doc-body { font-size: 16px; }
  .prev-next { grid-template-columns: minmax(0, 1fr); }
}
`;

fs.writeFileSync(path.join(doctrineDir, 'style.css'), STYLE_CSS, 'utf8');

// ---------------- Shared page fragments ----------------

function topbarHtml(htmlRelPath, { isIndex }) {
  const mixerHref = '/';
  const indexHref = relUrl(htmlRelPath, 'index.html');
  const zipHref = relUrl(htmlRelPath, zipFileName);
  void isIndex;
  return `<header class="topbar">
  <div class="topbar-inner">
    <a class="topbar-brand" href="${mixerHref}" title="Open the CODETRY mixer"><span class="mark"></span>CODETRY</a>
    <a class="topbar-crumb" href="${indexHref}">Doctrine corpus</a>
    <div class="topbar-actions">
      <a class="btn btn-small btn-on-dark" href="${zipHref}" download>Download full ZIP</a>
      <a class="btn btn-small btn-on-dark" href="${mixerHref}">Open Mixer →</a>
    </div>
  </div>
</header>`;
}

function pageFooterHtml(htmlRelPath) {
  const rel = (p) => relUrl(htmlRelPath, p);
  return `<footer class="page-footer">
  <div class="wrap">
    <span>Doctrine prose © 2026 Bobbie Parr · CC BY 4.0 · Credit: <strong>Bobbie Parr (Headwaters)</strong></span>
    <span>
      <a href="${rel('PUBLIC-LICENSE-NOTICE.html')}">License notice &amp; provenance</a> ·
      <a href="${rel('LICENSE.html')}">CC BY 4.0 license</a> ·
      <a href="https://github.com/OurHeadwaters/codetry" target="_blank" rel="noopener noreferrer">Source code (MIT) ↗</a> ·
      <a href="https://codetry.ca">codetry.ca</a>
    </span>
  </div>
</footer>`;
}

function licenseFooterHtml(htmlRelPath, doc) {
  const rel = (p) => relUrl(htmlRelPath, p);
  const rawHref = rel(`raw/${doc.rel}`);
  return `<div class="license-footer">
  <p><strong>License &amp; attribution (CC BY 4.0):</strong> This text is part of the Codetry / Headwaters doctrine corpus, licensed under the <a href="${rel('LICENSE.html')}">Creative Commons Attribution 4.0 International License</a>.</p>
  <p>Copyright <code>(c) 2026</code> Bobbie Parr · Credit: <strong>Bobbie Parr (Headwaters)</strong>. If you share or adapt this text, credit <em>Bobbie Parr (Headwaters)</em>, link to the CC BY 4.0 license, and indicate if changes were made. Full terms: <a href="${rel('PUBLIC-LICENSE-NOTICE.html')}">Public License Notice &amp; Provenance</a>.</p>
  <p><a href="${escapeAttr(rawHref)}" download>Download original source file</a> (<code>${escapeHtml(doc.rel)}</code>)</p>
</div>`;
}

function htmlPage({ htmlRelPath, title, description, bodyHtml, extraScript = '' }) {
  const cssHref = relUrl(htmlRelPath, 'style.css');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeAttr(description)}">
<meta name="theme-color" content="#213b35">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${cssHref}">
</head>
<body>
${bodyHtml}
${extraScript}
</body>
</html>
`;
}

// ---------------- Index page ----------------

function renderIndex() {
  const htmlRelPath = 'index.html';
  const rel = (p) => relUrl(htmlRelPath, p);

  const pillItems = orderedCollectionKeys
    .map((key) => `<a class="pill" href="#${escapeAttr(`col-${slugKey(key)}`)}">${escapeHtml(collectionLabelFor(key))} <span class="pill-count">${byCollection.get(key).length}</span></a>`)
    .join('\n        ');

  const sections = orderedCollectionKeys
    .map((key) => {
      const list = byCollection.get(key);
      const cards = list
        .map((d) => {
          const hay = `${d.title} ${d.excerpt} ${d.rel}`.toLowerCase();
          const kindLabel = d.isMarkdown ? 'Markdown' : 'Plain text';
          return `<article class="doc-card" data-hay="${escapeAttr(hay)}">
            <a class="doc-card-title" href="${rel(d.htmlRel)}">${escapeHtml(d.title)}</a>
            <p class="doc-card-excerpt">${escapeHtml(d.excerpt)}</p>
            <div class="doc-card-meta"><span>${escapeHtml(d.rel)}</span><span>${kindLabel} · ${formatBytes(d.sizeBytes)}</span></div>
          </article>`;
        })
        .join('\n');

      return `<section class="collection" id="${escapeAttr(`col-${slugKey(key)}`)}">
        <div class="collection-head">
          <h2>${escapeHtml(collectionLabelFor(key))}</h2>
          <span class="collection-count">${list.length} ${list.length === 1 ? 'file' : 'files'}</span>
        </div>
        <p class="collection-blurb">${escapeHtml(collectionBlurbFor(key))}</p>
        <div class="doc-grid">
${cards}
        </div>
      </section>`;
    })
    .join('\n');

  const bodyHtml = `${topbarHtml(htmlRelPath, { isIndex: true })}
<main>
  <section class="hero wrap">
    <p class="eyebrow">Open doctrine · CC BY 4.0 · Prior art &amp; public knowledge</p>
    <h1 class="hero-title">The Codetry Doctrine &amp; Research Corpus</h1>
    <p class="hero-lead">Every doctrine paper, foundation text, research map, and formal note published alongside CODETRY — readable right here in your browser, searchable across the full corpus, and downloadable as Markdown or one ZIP archive. No account, no tracking, no sign-in.</p>
    <div class="hero-actions">
      <a class="btn btn-accent" href="${rel(zipFileName)}" download>↓ Download full corpus ZIP (${(zipSize / (1024 * 1024)).toFixed(2)} MB)</a>
      <a class="btn btn-primary" href="${licenseNoticeDoc ? rel(licenseNoticeDoc.htmlRel) : `#col-${slugKey('(root)')}`}">Read license &amp; attribution</a>
      <a class="btn btn-outline" href="${rel('LICENSE.html')}">CC BY 4.0 license</a>
      <a class="btn btn-outline" href="https://github.com/OurHeadwaters/codetry" target="_blank" rel="noopener noreferrer">GitHub source repo ↗</a>
      <a class="btn btn-outline" href="/">Open CODETRY Mixer</a>
    </div>
    <div class="hero-grid">
      <div class="info-card">
        <h3>License &amp; credit</h3>
        <p><strong>CC BY 4.0</strong> — Copyright (c) 2026 Bobbie Parr.</p>
        <p>When sharing or adapting these texts, credit <strong>Bobbie Parr (Headwaters)</strong>, link to <code>creativecommons.org/licenses/by/4.0/</code>, and note any changes.</p>
      </div>
      <div class="info-card">
        <h3>Corpus contents</h3>
        <p><strong>${docs.length} files</strong> in ${orderedCollectionKeys.length} collections (${docs.filter((d) => d.isMarkdown).length} Markdown documents plus license and plain-text files).</p>
        <p>Internal cross-references between bundled papers link directly to their HTML pages.</p>
      </div>
      <div class="info-card">
        <h3>Archive checksum (SHA-256)</h3>
        <p>The ZIP below is byte-identical to the archive on GitHub Releases.</p>
        <p class="hash-line">${escapeHtml(zipSha256)}</p>
      </div>
    </div>
  </section>

  <div class="wrap">
    <div class="pill-bar" aria-label="Jump to collection">
      ${pillItems}
    </div>
  </div>

  <div class="search-panel">
    <div class="wrap">
      <div class="search-row">
        <input id="doctrine-search" class="search-input" type="search" placeholder="Search titles and full text across all ${docs.length} files (try: gate, aquifer, soundbite, FEP)…" autocomplete="off" aria-label="Search doctrine corpus">
        <button id="search-clear" class="btn btn-outline" type="button" hidden>Clear</button>
      </div>
      <div id="search-status" class="search-status">Showing all ${docs.length} files grouped by collection. Full-text search runs entirely in your browser.</div>
    </div>
  </div>

  <div class="wrap">
    <div id="search-results" hidden></div>
    <div id="collections">
      ${sections}
    </div>
  </div>
</main>
${pageFooterHtml(htmlRelPath)}`;

  const script = `<script>
(function () {
  var input = document.getElementById('doctrine-search');
  var clearBtn = document.getElementById('search-clear');
  var status = document.getElementById('search-status');
  var resultsEl = document.getElementById('search-results');
  var collectionsEl = document.getElementById('collections');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.doc-card'));
  var collections = Array.prototype.slice.call(document.querySelectorAll('#collections .collection'));
  var indexPromise = null;
  var searchToken = 0;

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch(${JSON.stringify(rel('search-index.json'))})
        .then(function (r) { if (!r.ok) throw new Error('index ' + r.status); return r.json(); })
        .catch(function () { indexPromise = null; return null; });
    }
    return indexPromise;
  }

  function snippetFor(body, terms, maxLen) {
    var lower = body.toLowerCase();
    var pos = -1;
    for (var i = 0; i < terms.length; i++) {
      var p = lower.indexOf(terms[i]);
      if (p !== -1 && (pos === -1 || p < pos)) pos = p;
    }
    var start = pos === -1 ? 0 : Math.max(0, pos - 90);
    var slice = body.slice(start, start + maxLen);
    if (start > 0) slice = '…' + slice;
    if (start + maxLen < body.length) slice += '…';
    var lowerSlice = slice.toLowerCase();
    var spans = [];
    terms.forEach(function (t) {
      if (!t) return;
      var from = 0;
      var p = lowerSlice.indexOf(t, from);
      while (p !== -1) {
        spans.push([p, p + t.length]);
        from = p + t.length;
        p = lowerSlice.indexOf(t, from);
      }
    });
    if (!spans.length) return escapeHtml(slice);
    spans.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var merged = [];
    spans.forEach(function (s) {
      if (!merged.length || s[0] > merged[merged.length - 1][1]) merged.push([s[0], s[1]]);
      else merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], s[1]);
    });
    var out = '';
    var cursor = 0;
    merged.forEach(function (m) {
      out += escapeHtml(slice.slice(cursor, m[0])) + '<mark>' + escapeHtml(slice.slice(m[0], m[1])) + '</mark>';
      cursor = m[1];
    });
    out += escapeHtml(slice.slice(cursor));
    return out;
  }

  function runSearch() {
    var q = input.value.trim().toLowerCase();
    clearBtn.hidden = !q;
    var myToken = ++searchToken;

    if (!q) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
      collectionsEl.hidden = false;
      cards.forEach(function (c) { c.hidden = false; });
      collections.forEach(function (s) { s.hidden = false; });
      status.textContent = 'Showing all ${docs.length} files grouped by collection. Full-text search runs entirely in your browser.';
      return;
    }

    var terms = q.split(/\\s+/).filter(Boolean);

    // Instant title/excerpt/path filter (no fetch required).
    var localCount = 0;
    cards.forEach(function (c) {
      var hay = c.getAttribute('data-hay') || '';
      var ok = terms.every(function (t) { return hay.indexOf(t) !== -1; });
      c.hidden = !ok;
      if (ok) localCount++;
    });
    collections.forEach(function (s) {
      var visible = Array.prototype.some.call(s.querySelectorAll('.doc-card'), function (c) { return !c.hidden; });
      s.hidden = !visible;
    });
    status.textContent = 'Searching full text… (' + localCount + ' title/excerpt matches so far)';

    loadIndex().then(function (data) {
      if (myToken !== searchToken) return;
      if (!data) {
        status.textContent = localCount + ' title/excerpt matches for "' + q + '" (full-text index unavailable offline until cached).';
        return;
      }
      var matches = [];
      for (var i = 0; i < data.length; i++) {
        var item = data[i];
        var hay = (item.t + ' ' + item.c + ' ' + item.b).toLowerCase();
        var all = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        if (all) matches.push(item);
      }
      collectionsEl.hidden = true;
      resultsEl.hidden = false;
      var cap = 80;
      var shown = matches.slice(0, cap);
      var html = '<div class="collection"><div class="collection-head"><h2>Full-text results</h2><span class="collection-count">' + matches.length + ' matches</span></div>';
      html += '<div class="doc-grid">';
      shown.forEach(function (m) {
        var href = ${JSON.stringify(rel(''))} + m.h.split('/').map(encodeURIComponent).join('/');
        html += '<article class="doc-card"><a class="doc-card-title" href="' + href + '">' + escapeHtml(m.t) + '</a>' +
          '<p class="doc-card-excerpt">' + snippetFor(m.b, terms, 250) + '</p>' +
          '<div class="doc-card-meta"><span>' + escapeHtml(m.c) + '</span><span>' + escapeHtml(m.p) + '</span></div></article>';
      });
      html += '</div>';
      if (matches.length > cap) html += '<p class="collection-blurb" style="margin-top:14px">Showing first ' + cap + ' of ' + matches.length + ' matches — add another word to narrow down.</p>';
      html += '</div>';
      resultsEl.innerHTML = html;
      status.textContent = matches.length + ' document' + (matches.length === 1 ? '' : 's') + ' matching all terms of "' + q + '" (searched ' + data.length + ' files).';
    });
  }

  var debounceTimer = null;
  input.addEventListener('input', function () {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSearch, 110);
  });
  input.addEventListener('focus', function () { loadIndex(); }, { once: true });
  clearBtn.addEventListener('click', function () {
    input.value = '';
    runSearch();
    input.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== input) {
      e.preventDefault();
      input.focus();
    }
  });

  var params = new URLSearchParams(location.search);
  var initialQ = params.get('q');
  if (initialQ) {
    input.value = initialQ;
    runSearch();
  }
})();
</script>`;

  const page = htmlPage({
    htmlRelPath,
    title: 'CODETRY Doctrine & Research Corpus (CC BY 4.0)',
    description: 'Read and search the complete CC BY 4.0 Codetry doctrine corpus by Bobbie Parr (Headwaters), or download the full archive. Open knowledge, offline-cacheable.',
    bodyHtml,
    extraScript: script,
  });
  fs.writeFileSync(path.join(doctrineDir, 'index.html'), page, 'utf8');
}

function slugKey(key) {
  return key.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
}

// ---------------- Per-document pages ----------------

function buildTocHtml(headings) {
  const h2Count = headings.filter((h) => h.depth === 2).length;
  if (h2Count < 3) return '';
  const filtered = headings.filter((h) => h.depth === 2 || h.depth === 3);
  // Build a simple tree of h2 nodes with h3 children.
  const roots = [];
  for (const h of filtered) {
    if (h.depth === 2 || roots.length === 0) {
      roots.push({ ...h, children: [] });
    } else {
      roots[roots.length - 1].children.push(h);
    }
  }
  const renderNodes = (nodes) =>
    `<ul>${nodes
      .map((n) => `<li><a href="#${escapeAttr(n.id)}">${escapeHtml(n.text)}</a>${n.children?.length ? renderNodes(n.children) : ''}</li>`)
      .join('')}</ul>`;
  return `<details class="toc" open><summary>On this page</summary>${renderNodes(roots)}</details>`;
}

function renderDocPage(doc) {
  const htmlRelPath = doc.htmlRel;
  const rel = (p) => relUrl(htmlRelPath, p);
  const rawHref = rel(`raw/${doc.rel.split('/').map(encodeURIComponent).join('/')}`);
  const zipHref = rel(zipFileName);

  const sameCollection = byCollection.get(doc.collection) || [doc];
  const globalIdx = orderedIndexByRel.get(doc.rel);
  const prevDoc = globalIdx > 0 ? orderedDocs[globalIdx - 1] : null;
  const nextDoc = globalIdx < orderedDocs.length - 1 ? orderedDocs[globalIdx + 1] : null;

  const sidebarItems = sameCollection
    .map((s) => `<a href="${rel(s.htmlRel)}"${s.rel === doc.rel ? ' class="active" aria-current="page"' : ''}>${escapeHtml(s.title)}</a>`)
    .join('\n');

  const readMinutes = Math.max(1, Math.round(doc.words / 210));
  const collectionAnchor = `col-${slugKey(doc.collection)}`;

  const tocHtml = doc.isMarkdown ? buildTocHtml(doc.headings) : '';
  const downloadLabel = doc.isMarkdown ? '↓ Markdown' : doc.rel === 'LICENSE' ? '↓ License file' : '↓ Plain text';

  const prevNextHtml = `<nav class="prev-next" aria-label="More in the doctrine corpus">
    ${prevDoc ? `<a class="pn-card prev" href="${rel(prevDoc.htmlRel)}"><span class="pn-kicker">← Previous document</span><span class="pn-title">${escapeHtml(prevDoc.title)}</span></a>` : '<span></span>'}
    ${nextDoc ? `<a class="pn-card next" href="${rel(nextDoc.htmlRel)}"><span class="pn-kicker">Next document →</span><span class="pn-title">${escapeHtml(nextDoc.title)}</span></a>` : '<span></span>'}
  </nav>`;

  const sidebarFilter = sameCollection.length > 10
    ? `<input class="sidebar-filter" type="search" placeholder="Filter this list…" aria-label="Filter document list" id="sidebar-filter">`
    : '';

  const bodyHtml = `${topbarHtml(htmlRelPath, { isIndex: false })}
<div class="reader-layout">
  <aside class="reader-sidebar" aria-label="Collection navigation">
    <div class="sidebar-card">
      <div class="sidebar-kicker">Browse</div>
      <div class="sidebar-links">
        <a href="${rel('index.html')}">← All ${docs.length} documents (index &amp; search)</a>
        <a href="${zipHref}" download>↓ Full corpus ZIP (${(zipSize / (1024 * 1024)).toFixed(2)} MB)</a>
        <a href="/">Open CODETRY Mixer →</a>
      </div>
    </div>
    <div class="sidebar-card list-card">
      <div class="sidebar-kicker">In this collection</div>
      <p class="sidebar-title">${escapeHtml(doc.collectionLabel)}</p>
      ${sidebarFilter}
      <nav class="sidebar-list" id="sidebar-list">
        ${sidebarItems}
      </nav>
    </div>
  </aside>

  <main class="reader-main">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="${rel('index.html')}">Doctrine corpus</a>
      <span>›</span>
      <a href="${rel(`index.html#${collectionAnchor}`)}">${escapeHtml(doc.collectionLabel)}</a>
    </nav>
    <header class="article-head">
      <h1>${escapeHtml(doc.title)}</h1>
      <div class="article-meta">
        <span class="badge-cc">CC BY 4.0</span>
        <span>© 2026 Bobbie Parr · <strong>Bobbie Parr (Headwaters)</strong></span>
        <span>·</span>
        <span>~${readMinutes} min read</span>
        <span>·</span>
        <code>${escapeHtml(doc.rel)}</code>
      </div>
      <div class="article-actions">
        <a class="btn btn-outline btn-small" href="${rawHref}" download>${downloadLabel}</a>
        <a class="btn btn-outline btn-small" href="${rel('PUBLIC-LICENSE-NOTICE.html')}">License &amp; provenance</a>
        <a class="btn btn-outline btn-small" href="${rel('index.html')}" rel="up">All documents</a>
      </div>
    </header>

    ${tocHtml}

    <article class="doc-body">
      ${doc.html}
    </article>

    ${prevNextHtml}
    ${licenseFooterHtml(htmlRelPath, doc)}
  </main>
</div>
${pageFooterHtml(htmlRelPath)}`;

  const script = sameCollection.length > 10
    ? `<script>
(function () {
  var input = document.getElementById('sidebar-filter');
  if (!input) return;
  var links = Array.prototype.slice.call(document.querySelectorAll('#sidebar-list a'));
  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase();
    links.forEach(function (a) {
      a.style.display = !q || a.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
    });
  });
})();
</script>`
    : '';

  return htmlPage({
    htmlRelPath,
    title: `${doc.title} — CODETRY Doctrine (CC BY 4.0)`,
    description: doc.excerpt || `${doc.title} — CC BY 4.0 doctrine text by Bobbie Parr (Headwaters).`,
    bodyHtml,
    extraScript: script,
  });
}

for (const doc of docs) {
  const outPath = path.join(doctrineDir, ...doc.htmlRel.split('/'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderDocPage(doc), 'utf8');
}

renderIndex();

const searchIndex = orderedDocs.map((d) => ({
  h: d.htmlRel,
  t: d.title,
  c: d.collectionLabel,
  p: d.rel,
  b: d.searchBody,
}));
fs.writeFileSync(path.join(doctrineDir, 'search-index.json'), JSON.stringify(searchIndex), 'utf8');

console.log(`Built doctrine reader: ${docs.length} HTML pages, index.html, style.css, search-index.json (${formatBytes(fs.statSync(path.join(doctrineDir, 'search-index.json')).size)}).`);
