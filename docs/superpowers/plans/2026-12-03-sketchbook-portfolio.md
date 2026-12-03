# Sketch-world portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Ray's static portfolio site: a 3D pencil-sketch home page you scroll-dive through (featured work only), plus flat sketchbook-style pages for videos, drawings, writing and about.

**Architecture:** Astro 7 static site. Content lives as Markdown files in three content collections, with schemas that fail the build on bad entries. The home page renders an ordered list of featured pieces, which is the accessible, no-JS fallback. One client script then turns that list into the Three.js sketch world ported from the approved demo. Pure logic (video links, sorting, trail maths, text wrapping) sits in small TypeScript modules with Vitest tests.

**Tech Stack:** Astro 7.4, Three.js 0.187 (vanilla, no React), Fontsource (Cabin Sketch, Caveat), Vitest 5, TypeScript 5.9, pnpm 11, sharp (Astro image service + placeholder art).

**Spec:** `docs/superpowers/specs/2026-12-03-sketchbook-portfolio-design.md`
**Visual reference:** `docs/superpowers/specs/2026-12-03-sketch-world-demo.html` (approved demo B; port its look and 3D code)

## Global Constraints

- Node **≥ 22.23.4** (Astro 7.4 requirement). This machine has 22.18.0 installed via winget. Upgrade it before Task 1: `winget upgrade --id OpenJS.NodeJS.22` (→ 22.23.5). Ray must approve this system change.
- pnpm only. Never create `package-lock.json` or `yarn.lock`. If install stops on unapproved build scripts, allow **only** `esbuild` and `sharp` in `pnpm-workspace.yaml`, using the setting name pnpm prints (pnpm 11: `allowBuilds`). Never use `dangerouslyAllowAllBuilds`.
- Dependencies (no others without a written reason):
  - runtime: `astro@^7.4.14`, `three@^0.187.0`, `@fontsource/cabin-sketch@^5.3.0`, `@fontsource/caveat@^5.3.0`, `sharp`
  - dev: `vitest@^5.1.2`, `@astrojs/check@^0.9.12`, `typescript@^5.9.3`, `@types/three@^0.187.0`
- All site text is English; `<html lang="en">`.
- Colours: paper `#f5efe3`, ink `#2a2622`, red `#d6452b`, card paper `#fbf8f1`, tape `#e6d6a5` (rgba .85), muted text `#7a7066`.
- Fonts:
  - Cabin Sketch 700: logo and headings
  - Caveat 400/600: nav, captions, labels, UI
  - Long post body text: `Charter, 'Iowan Old Style', Georgia, serif`
  - Fonts are self-hosted via Fontsource; no font CDN requests.
- URLs: `/`, `/videos/`, `/videos/<slug>/`, `/drawings/`, `/drawings/<slug>/`, `/writing/`, `/writing/<slug>/`, `/about/`, plus a 404 page. Slugs come from file names.
- Every internal link and asset path goes through `withBase()` (Task 1) so a sub-path host works.
- Three.js is imported **only** by the home page script. Home-page JavaScript ≤ **250 KB gzipped**. Page textures ≤ **1024 px** wide.
- Commit at the end of each task **only if Ray approved committing** when execution started. Never push.

## Review Focus

1. **A remote thumbnail or image URL fails to load, or blocks cross-origin use** (YouTube thumbnails, any `https://` image). The 3D page should fall back to the lined-paper card with the title, with no console errors. Pinned in Task 7, Step 6.
2. **Very long titles** (60+ characters) on canvas cards and labels. They wrap to at most 3 lines with "…" and never overflow or hang. Pinned by the `wrapLines` tests in Task 6.
3. **No featured pieces, or no content at all.** The home page falls back to the latest 8. With zero pieces it still renders the intro and end sign, and the section pages say "Nothing here yet." Pinned by the `pickTrail([])` test (Task 3) and the zero-count layout tests (Task 6).
4. **Real-world video links with extra bits** (`www.`/`m.` hosts, `&t=42s`, `?si=`, `?usp=sharing`, unlisted Vimeo hashes). They should still give the right player. Pinned in the Task 2 test table.
5. **One featured piece, or a viewport so short that the page can't scroll** (`maxScroll` = 0). The camera and scroll maths must stay finite, with no NaN, and the dive still shows the page. Pinned by the `count = 1` / `maxScroll = 0` tests in Task 6.

---

### Task 1: Project skeleton, base layout, paths helper

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `astro.config.ts`, `tsconfig.json`
- Create: `src/lib/paths.ts`, `src/layouts/Base.astro`, `src/styles/global.css`, `src/pages/index.astro` (temporary), `src/pages/404.astro`
- Test: `tests/paths.test.ts`

**Interfaces:**
- Produces:
  - `joinBase(base: string, path: string): string`
  - `withBase(path: string): string`, which is `joinBase(import.meta.env.BASE_URL, path)`
  - `Base.astro` props: `{ title: string; description?: string; bodyClass?: string }`. It renders the header (logo "Ray" → `/`; nav: videos · drawings · writing · about, with `aria-current="page"` on the active one) and the footer.
  - `global.css` classes used later: `.paper-card`, `.tape`, `.handwritten`, `.sr-only`

- [ ] **Step 1: Confirm Node.** Run `node -v`. Expected: `v22.23.4` or higher. If lower, stop and ask Ray to run the winget upgrade from Global Constraints.
- [ ] **Step 2: Create `package.json` and install.**
  - Fields: `"name": "ray-portfolio"`, `"private": true`, `"type": "module"`.
  - Scripts: `"dev": "astro dev"`, `"build": "astro build"`, `"preview": "astro preview"`, `"check": "astro check"`, `"test": "vitest run"`.
  - Then run `pnpm add` and `pnpm add -D` with the exact versions from Global Constraints.
  - Expected: `node_modules/` exists and there is no `package-lock.json`.
- [ ] **Step 3: Config files.**
  - `tsconfig.json`: `{ "extends": "astro/tsconfigs/strict", "include": [".astro/types.d.ts", "**/*"], "exclude": ["dist"] }`
  - `astro.config.ts`: `defineConfig({ base: '/' })`. Keep `base` in a `const base = '/'` so Task 5 can reuse it.
- [ ] **Step 4: Write the failing test** `tests/paths.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { joinBase } from '../src/lib/paths';

describe('joinBase', () => {
  it('root base', () => expect(joinBase('/', '/videos/')).toBe('/videos/'));
  it('sub-path base with slash', () => expect(joinBase('/ray/', '/videos/')).toBe('/ray/videos/'));
  it('sub-path base without slash', () => expect(joinBase('/ray', '/')).toBe('/ray/'));
  it('path without leading slash', () => expect(joinBase('/ray/', 'about/')).toBe('/ray/about/'));
});
```

- [ ] **Step 5: Run** `pnpm test`. Expected: FAIL, cannot resolve `../src/lib/paths`.
- [ ] **Step 6: Implement `joinBase` and `withBase`** in `src/lib/paths.ts`. Normalise to exactly one slash between base and path.
- [ ] **Step 7: Run** `pnpm test`. Expected: 4 passed.
- [ ] **Step 8: Base layout, styles, temporary pages.**
  - **`Base.astro`:**
    - imports `@fontsource/cabin-sketch/700.css`, `@fontsource/caveat/400.css`, `@fontsource/caveat/600.css` and `../styles/global.css`
    - `<html lang="en">`, `<meta name="viewport">`, `<title>{title}</title>` and a meta description
    - header and nav as in the demo: logo 58px Cabin Sketch; nav 27px Caveat with the red squiggle `::after` underline on hover and `aria-current`
  - **`global.css`:**
    - `body` paper colour plus the demo's SVG noise background
    - the paper-card, tape and handwritten styles from the demo's `.sheet`, `.photo::before` and labels
    - `.sr-only` (visually hidden, still focusable)
  - **Temporary pages:**
    - `index.astro` renders `<Base title="Ray">` with an `<h1>`
    - `404.astro` says "This page wandered off." with a link home through `withBase('/')`
- [ ] **Step 9: Verify.** Run `pnpm check && pnpm build`. Expected: 0 errors, and `dist/index.html` plus `dist/404.html` exist. Then run `pnpm dev`, open `http://localhost:4321/`, and confirm the sketchy fonts render (not a fallback cursive) and the nav underline draws on hover.
- [ ] **Step 10: Commit** (if approved). `git add -A && git commit -m "feat: astro skeleton with sketchbook base layout"`

---

### Task 2: Video links → players

**Files:**
- Create: `src/lib/video.ts`
- Test: `tests/video.test.ts`

**Interfaces:**
- Produces:

```ts
export type VideoSource =
  | { type: 'youtube'; id: string }
  | { type: 'vimeo'; id: string; hash?: string }
  | { type: 'drive'; id: string }
  | { type: 'file'; src: string };
export function parseVideo(value: string): VideoSource | null;
export function embedUrl(v: Exclude<VideoSource, { type: 'file' }>): string;
export function youtubeThumbnail(id: string): string;
export function videoEmbedHtml(v: VideoSource, title: string, base: string): string;
```

- [ ] **Step 1: Write the failing tests** `tests/video.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { parseVideo, embedUrl, youtubeThumbnail, videoEmbedHtml } from '../src/lib/video';

const Y = 'aqz-KE-bpKQ';
describe('parseVideo', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${Y}`, { type: 'youtube', id: Y }],
    [`https://m.youtube.com/watch?v=${Y}&t=42s`, { type: 'youtube', id: Y }],
    [`https://youtu.be/${Y}?si=abc`, { type: 'youtube', id: Y }],
    [`https://youtube.com/shorts/${Y}`, { type: 'youtube', id: Y }],
    ['https://vimeo.com/76979871', { type: 'vimeo', id: '76979871' }],
    ['https://vimeo.com/76979871/abc123def0', { type: 'vimeo', id: '76979871', hash: 'abc123def0' }],
    ['https://drive.google.com/file/d/1AbC_dEf-123/view?usp=sharing', { type: 'drive', id: '1AbC_dEf-123' }],
    ['https://example.com/loop.mp4', { type: 'file', src: 'https://example.com/loop.mp4' }],
    ['/videos/loop.webm', { type: 'file', src: '/videos/loop.webm' }],
  ])('%s', (input, expected) => expect(parseVideo(input)).toEqual(expected));

  it.each(['https://example.com/page', 'https://www.youtube.com/watch?list=PL123', 'loop.mov', ''])(
    'rejects %s', input => expect(parseVideo(input)).toBeNull());
});

describe('embedUrl / youtubeThumbnail', () => {
  it('youtube', () => expect(embedUrl({ type: 'youtube', id: Y })).toBe(`https://www.youtube-nocookie.com/embed/${Y}`));
  it('vimeo unlisted', () => expect(embedUrl({ type: 'vimeo', id: '76979871', hash: 'abc123def0' }))
    .toBe('https://player.vimeo.com/video/76979871?h=abc123def0'));
  it('drive', () => expect(embedUrl({ type: 'drive', id: '1AbC_dEf-123' })).toBe('https://drive.google.com/file/d/1AbC_dEf-123/preview'));
  it('thumbnail', () => expect(youtubeThumbnail(Y)).toBe(`https://i.ytimg.com/vi/${Y}/hqdefault.jpg`));
});

describe('videoEmbedHtml', () => {
  it('iframe escapes the title and lazy-loads', () => {
    const html = videoEmbedHtml({ type: 'youtube', id: Y }, 'Walk & "run"', '/');
    expect(html).toContain('class="player"');
    expect(html).toContain('title="Walk &amp; &quot;run&quot;"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('allowfullscreen');
  });
  it('local file gets the base', () =>
    expect(videoEmbedHtml({ type: 'file', src: '/videos/loop.webm' }, 'Loop', '/ray/')).toContain('src="/ray/videos/loop.webm"'));
  it('remote file keeps its URL and uses native controls', () => {
    const html = videoEmbedHtml({ type: 'file', src: 'https://example.com/loop.mp4' }, 'Loop', '/ray/');
    expect(html).toContain('<video controls preload="metadata" src="https://example.com/loop.mp4"');
  });
});
```

- [ ] **Step 2: Run** `pnpm test tests/video.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/lib/video.ts`.**
  - Parse with `new URL()` inside try/catch. Accept only these hosts: `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `vimeo.com`, `www.vimeo.com`, `drive.google.com`.
  - IDs must match `/^[\w-]+$/`.
  - Strings starting with `/` skip URL parsing.
  - A file is anything whose pathname ends `.mp4` or `.webm` (case-insensitive).
  - The `.player` wrapper is 16:9 (CSS comes in Task 4). Iframes get `allow="autoplay; fullscreen; picture-in-picture"`.
  - Use `joinBase` from Task 1 for local file paths.
- [ ] **Step 4: Run** `pnpm test`. Expected: all pass.
- [ ] **Step 5: Commit** (if approved). `git add -A && git commit -m "feat: parse video links into embeds"`

---

### Task 3: Content collections, pure helpers, placeholder content

**Files:**
- Create: `src/content.config.ts`, `src/lib/collections.ts`, `src/lib/content.ts`, `scripts/make-placeholders.mjs`
- Create: content under `src/content/videos/`, `src/content/drawings/`, `src/content/writing/` (listed in Step 7)
- Test: `tests/collections.test.ts`

**Interfaces:**
- Consumes: `parseVideo`, `youtubeThumbnail` (Task 2); `withBase` (Task 1)
- Produces (pure, `src/lib/collections.ts`):

```ts
type Dated = { data: { date: Date } };
export function newestFirst<T extends Dated>(items: T[]): T[];                        // returns a new array
export function pickTrail<T extends { data: { date: Date; featured: boolean } }>(items: T[], fallback?: number): T[]; // default fallback 8
export function prevNext<T extends { id: string }>(items: T[], id: string): { newer: T | null; older: T | null };
export function rotationFor(seed: string): number;                                     // degrees in [-3, 3], deterministic
export function formatDate(d: Date): string;                                           // 'Nov 20, 2026'
```

- Produces (Astro-only, `src/lib/content.ts`):

```ts
export type Section = 'videos' | 'drawings' | 'writing';
export type Piece = { section: Section; id: string; title: string; date: Date; featured: boolean;
  href: string; image: ImageMetadata | string | null; meta: string };   // meta e.g. 'animation · 2026'
export async function getPublished<S extends Section>(s: S): Promise<CollectionEntry<S>[]>; // drafts removed, newest first
export async function allPieces(): Promise<Piece[]>;   // all three sections, newest first
```

  How `Piece.image` is chosen:
  - videos: `thumbnail` if set, otherwise `youtubeThumbnail(id)` for YouTube, otherwise `null`
  - drawings: `image`
  - writing: `cover` if set, otherwise `null`

- [ ] **Step 1: Write the failing tests** `tests/collections.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { newestFirst, pickTrail, prevNext, rotationFor, formatDate } from '../src/lib/collections';

const e = (id: string, date: string, featured = false) => ({ id, data: { date: new Date(date), featured } });
const items = [e('a', '2024-01-01'), e('b', '2026-05-01', true), e('c', '2025-03-01', true), e('d', '2023-01-01')];

describe('collections', () => {
  it('newestFirst sorts without mutating', () => {
    expect(newestFirst(items).map(i => i.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(items[0].id).toBe('a');
  });
  it('pickTrail keeps only featured, newest first', () => expect(pickTrail(items).map(i => i.id)).toEqual(['b', 'c']));
  it('pickTrail falls back to latest N when none featured', () =>
    expect(pickTrail(items.map(i => ({ ...i, data: { ...i.data, featured: false } })), 2).map(i => i.id)).toEqual(['b', 'c']));
  it('pickTrail of nothing is empty', () => expect(pickTrail([])).toEqual([]));
  it('prevNext', () => {
    const sorted = newestFirst(items);
    expect(prevNext(sorted, 'c')).toEqual({ newer: sorted[0], older: sorted[2] });
    expect(prevNext(sorted, 'b').newer).toBeNull();
    expect(prevNext(sorted, 'd').older).toBeNull();
  });
  it('rotationFor is stable, in range, and varied', () => {
    expect(rotationFor('fox')).toBe(rotationFor('fox'));
    const r = ['a', 'b', 'c', 'd', 'e', 'f'].map(rotationFor);
    r.forEach(x => expect(Math.abs(x)).toBeLessThanOrEqual(3));
    expect(new Set(r).size).toBeGreaterThan(1);
  });
  it('formatDate ignores the build machine time zone', () => expect(formatDate(new Date('2026-11-20'))).toBe('Nov 20, 2026'));
});
```

- [ ] **Step 2: Run** `pnpm test tests/collections.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/lib/collections.ts`.**
  - `formatDate` uses `toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })`.
  - `rotationFor` uses any small string hash mapped onto [-3, 3].
- [ ] **Step 4: Run** `pnpm test`. Expected: all pass.
- [ ] **Step 5: Write `src/content.config.ts`.** Use `defineCollection` from `astro:content`, `glob` from `astro/loaders` and `z` from `astro/zod` (Zod 4).
  - Shared fields: `title: z.string().min(1)`, `date: z.coerce.date()`, `featured: z.boolean().default(false)`, `summary: z.string().optional()`, `draft: z.boolean().default(false)`.
  - **videos** (`glob({ pattern: '**/*.md', base: './src/content/videos' })`):
    - `video: z.string().refine(v => parseVideo(v) !== null, 'video must be a YouTube, Vimeo or Google Drive link, or an .mp4/.webm file')`
    - `kind: z.enum(['animation', 'recording']).default('animation')`
    - `thumbnail: z.union([image(), z.url()]).optional()`
    - an object-level `.refine` that requires `thumbnail` unless `parseVideo(video)?.type === 'youtube'`, with message `'thumbnail is required unless the video is on YouTube'` and `path: ['thumbnail']`
  - **drawings:**
    - `image: z.union([image(), z.url()])`
    - `medium: z.string().optional()`
    - `alt: z.string().optional()`, which defaults to the title where used
  - **writing:**
    - `cover: z.union([image(), z.url()]).optional()`
  - Local videos go in `public/videos/` and are referenced as `/videos/<file>`.
- [ ] **Step 6: Implement `src/lib/content.ts`** with `getCollection(s, e => !e.data.draft)`, then `newestFirst`. Section hrefs come from `withBase(\`/${section}/${id}/\`)`.
- [ ] **Step 7: Placeholder art and content.**
  - **`scripts/make-placeholders.mjs`** (sharp; run once with `node scripts/make-placeholders.mjs`):
    - writes 1600×1200 JPGs of abstract gradients plus circles, reusing `PALETTES` from the demo
    - output: `src/content/drawings/{fox-in-the-snow,harbour-at-dusk,moth-study,unfinished-sketch}.jpg` and `src/content/videos/night-market.jpg`
  - **Entries.** Every `summary` starts with "Placeholder —". All placeholder videos use `https://youtu.be/aqz-KE-bpKQ` (Big Buck Bunny, CC-BY Blender Foundation), noted in a YAML comment.
    - `videos/night-market.md`: featured, with `thumbnail: ./night-market.jpg`
    - `videos/walk-cycle-test.md`: featured, no thumbnail
    - `videos/inking-a-page.md`: `kind: recording`
    - `drawings/fox-in-the-snow.md`: featured
    - `drawings/harbour-at-dusk.md`
    - `drawings/moth-study.md`: featured
    - `drawings/unfinished-sketch.md`: `draft: true`
    - `writing/how-i-storyboard-a-loop.md`: featured. Its body has a bare YouTube link on its own line (exercised in Task 5) and is long enough to read as a post.
    - `writing/notes-on-colour-scripts.md`
- [ ] **Step 8: Verify that the schema rejects bad entries.**
  - Temporarily add `src/content/videos/bad.md` with `video: https://example.com/page` and no thumbnail.
  - Run `pnpm build`. Expected: the build fails, naming `bad.md` and showing the video message.
  - Delete `bad.md`. Run `pnpm build` again. Expected: success.
- [ ] **Step 9: Commit** (if approved). `git add -A && git commit -m "feat: content collections, helpers and placeholder work"`

---

### Task 4: Section lists, piece pages, about

**Files:**
- Create: `src/components/Art.astro`, `src/components/TapedThumb.astro`, `src/components/VideoPlayer.astro`, `src/components/PrevNext.astro`, `src/layouts/Prose.astro`
- Create: `src/pages/{videos,drawings,writing}/index.astro`, `src/pages/{videos,drawings,writing}/[slug].astro`, `src/pages/about.md`
- Modify: `src/styles/global.css` (grid, `.player` 16:9, prose)

**Interfaces:**
- Consumes: `getPublished`, `Piece`, `allPieces` (Task 3); `prevNext`, `rotationFor`, `formatDate` (Task 3); `parseVideo`, `videoEmbedHtml` (Task 2); `withBase` (Task 1)
- Produces:
  - `Art.astro` props `{ src: ImageMetadata | string; alt: string; width?: number; loading?: 'lazy' | 'eager'; class?: string }`. Local images go through `<Image>`, URL strings through a plain `<img>`.
  - `TapedThumb.astro` props `{ href: string; title: string; meta: string; image: ImageMetadata | string | null; seed: string; play?: boolean }`. The image is decorative (`alt=""`). Rotation is `rotationFor(seed)`. With no image it shows a lined paper card with the title.
  - `VideoPlayer.astro` props `{ video: string; title: string }`, which renders `videoEmbedHtml(parseVideo(video)!, title, import.meta.env.BASE_URL)` via `set:html`.
  - `Prose.astro`: works both as a Markdown layout (`frontmatter.title`) and with props `{ title: string; date?: Date }`.

- [ ] **Step 1: Components and layout** as specified in Interfaces. Styles follow the demo's taped pages:
  - white 6px border, tape strip, ink shadow
  - thumbnail grid `repeat(auto-fill, minmax(240px, 1fr))`
  - Caveat captions: title 28px, meta 20px in `#7a7066`
- [ ] **Step 2: List pages.**
  - **Videos / Drawings:** grid of `TapedThumb`, newest first. Videos pass `play` and meta `'<kind> · <year>'`. Drawings use meta `'<medium or "drawing"> · <year>'`.
  - **Writing:** notebook entries with title (Cabin Sketch), `formatDate` and summary.
  - Every list shows "Nothing here yet." when empty.
- [ ] **Step 3: Piece pages** (`getStaticPaths` from `getPublished`; body via `render(entry)` from `astro:content`):
  - **Video:** title, date, kind, `VideoPlayer`, notes.
  - **Drawing:** title, date, medium, `Art` at width 1600 (alt = `alt ?? title`), wrapped in a link to the original (`src.src` for local images, the URL otherwise), then notes.
  - **Writing:** uses `Prose`. Title and date in the sketchy fonts, body in the serif stack, cover via `Art` if set.
  - Every piece page has `PrevNext` with "← newer" / "older →" links within its section.
- [ ] **Step 4: `src/pages/about.md`** with `layout: ../layouts/Prose.astro`, `title: About`, and placeholder text saying it is a placeholder.
- [ ] **Step 5: Verify.**
  - Run `pnpm check && pnpm build`. Expected: 0 errors.
  - The built files under `dist/videos/`, `dist/drawings/` and `dist/writing/` should contain one folder per non-draft entry, and **no** `unfinished-sketch`.
  - Run `pnpm preview` and click through every list, piece and prev/next link.
  - The YouTube player loads, and the drawing opens full-size.
  - Tab through a page: focus is visible on every link.
- [ ] **Step 6: Commit** (if approved). `git add -A && git commit -m "feat: section lists, piece pages and about"`

---

### Task 5: Video links inside posts

**Files:**
- Create: `src/lib/remark-video-embeds.ts`
- Modify: `astro.config.ts` (add the plugin to `markdown.remarkPlugins`)
- Test: `tests/remark-video-embeds.test.ts`

**Interfaces:**
- Consumes: `parseVideo`, `videoEmbedHtml` (Task 2)
- Produces: `remarkVideoEmbeds(options: { base: string }): (tree: MdNode) => void`, where `type MdNode = { type: string; children?: MdNode[]; value?: string; url?: string }` is a local type, so no `@types/mdast` dependency.

- [ ] **Step 1: Write the failing tests:**

```ts
import { describe, it, expect } from 'vitest';
import { remarkVideoEmbeds } from '../src/lib/remark-video-embeds';

const yt = 'https://youtu.be/aqz-KE-bpKQ';
const link = (url: string) => ({ type: 'link', url, children: [{ type: 'text', value: url }] });
const run = (children: any[]) => { const tree = { type: 'root', children }; remarkVideoEmbeds({ base: '/' })(tree); return tree.children; };

describe('remarkVideoEmbeds', () => {
  it('replaces a paragraph holding only a video link', () => {
    const [node] = run([{ type: 'paragraph', children: [link(yt)] }]);
    expect(node.type).toBe('html');
    expect(node.value).toContain('youtube-nocookie.com/embed/aqz-KE-bpKQ');
  });
  it('leaves a link inside a sentence alone', () =>
    expect(run([{ type: 'paragraph', children: [{ type: 'text', value: 'see ' }, link(yt)] }])[0].type).toBe('paragraph'));
  it('leaves non-video links alone', () =>
    expect(run([{ type: 'paragraph', children: [link('https://example.com/')] }])[0].type).toBe('paragraph'));
  it('only touches top-level paragraphs', () =>
    expect(run([{ type: 'list', children: [{ type: 'paragraph', children: [link(yt)] }] }])[0].children[0].type).toBe('paragraph'));
});
```

- [ ] **Step 2: Run** `pnpm test tests/remark-video-embeds.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Only top-level `root.children` are checked. A paragraph qualifies when it has exactly one child that is a `link` and `parseVideo(url)` is not null. The player title is `'Video'`.
- [ ] **Step 4: Run** `pnpm test`. Expected: all pass.
- [ ] **Step 5: Wire it up.** In `astro.config.ts` add `markdown: { remarkPlugins: [[remarkVideoEmbeds, { base }]] }`. Run `pnpm build`, then `pnpm preview`, and open `/writing/how-i-storyboard-a-loop/`. Expected: the bare YouTube line renders as a player.
- [ ] **Step 6: Commit** (if approved). `git add -A && git commit -m "feat: bare video links in posts become players"`

---

### Task 6: Home page markup and trail maths

**Files:**
- Create: `src/scripts/sketch/layout.ts`
- Modify: `src/pages/index.astro` (replaces the temporary page)
- Modify: `src/styles/global.css` (home intro, trail list, end sign, hint, progress line)
- Test: `tests/layout.test.ts`

**Interfaces:**
- Consumes: `allPieces`, `Piece` (Task 3); `pickTrail` (Task 3); `Art` (Task 4); `withBase` (Task 1); `getImage` from `astro:assets`
- Produces (`src/scripts/sketch/layout.ts`, pure):

```ts
export const GAP = 9, FIRST_Z = -8, CAMERA_START_Z = 14;
export function pagePosition(i: number): { x: number; y: number; z: number };   // x = i%2 ? 3.4 : -3.4, y = [0.3,-0.5,0.7][i%3], z = FIRST_Z - i*GAP
export function cameraZ(progress: number, count: number): number;               // CAMERA_START_Z - clamp01(progress) * (max(count-1,0)*GAP + 12); NaN progress → 0
export function scrollForIndex(i: number, count: number, maxScroll: number): number; // clamp01((12 + i*GAP) / (max(count-1,0)*GAP + 12)) * maxScroll: camera 10 units in front of page i
export function scrollHeightVh(count: number): number;                          // max(2, count) * 90
export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number, maxLines?: number): string[]; // default 3
```

- Produces (DOM contract read by Task 7): `<ol id="trail" class="trail">`, where each `li > a` has `href` (the piece page) and these attributes:
  - `data-title`
  - `data-meta`
  - `data-type` (`video` | `drawing` | `writing`)
  - `data-image` (a URL; empty string when there is no image)

  Also present: `#intro`, `#label` (contains `b` and `span`), `#trail-end`, `#dot`, `.hint`.

- [ ] **Step 1: Write the failing tests** `tests/layout.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { pagePosition, cameraZ, scrollForIndex, scrollHeightVh, wrapLines } from '../src/scripts/sketch/layout';

const m = (s: string) => s.length * 10;
describe('trail layout', () => {
  it('pagePosition', () => {
    expect(pagePosition(0)).toEqual({ x: -3.4, y: 0.3, z: -8 });
    expect(pagePosition(1)).toEqual({ x: 3.4, y: -0.5, z: -17 });
  });
  it('cameraZ', () => {
    expect(cameraZ(0, 8)).toBe(14);
    expect(cameraZ(1, 8)).toBe(-61);
    expect(cameraZ(1, 1)).toBe(2);
    expect(cameraZ(NaN, 5)).toBe(14);
    expect(cameraZ(2, 5)).toBe(cameraZ(1, 5));
  });
  it('scrollForIndex', () => {
    expect(scrollForIndex(7, 8, 1000)).toBe(1000);
    expect(scrollForIndex(0, 8, 1000)).toBeCloseTo(160);
    expect(scrollForIndex(0, 1, 0)).toBe(0);
    expect(Number.isFinite(scrollForIndex(0, 0, 500))).toBe(true);
  });
  it('scrollHeightVh', () => { expect(scrollHeightVh(0)).toBe(180); expect(scrollHeightVh(8)).toBe(720); });
  it('wrapLines wraps by measured width', () =>
    expect(wrapLines('How I storyboard a 30-second loop', 120, m, 4)).toEqual(['How I', 'storyboard a', '30-second', 'loop']));
  it('wrapLines caps lines with an ellipsis', () =>
    expect(wrapLines('How I storyboard a 30-second loop', 120, m)).toEqual(['How I', 'storyboard a', '30-second…']));
  it('wrapLines keeps an over-long word on its own line', () =>
    expect(wrapLines('Supercalifragilistic', 50, m)).toEqual(['Supercalifragilistic']));
});
```

- [ ] **Step 2: Run** `pnpm test tests/layout.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `layout.ts`** to match the signatures above.
- [ ] **Step 4: Run** `pnpm test`. Expected: all pass.
- [ ] **Step 5: Write `src/pages/index.astro`.**
  - `pickTrail(await allPieces())` gives the trail items.
  - `data-image`:
    - local `ImageMetadata` → `(await getImage({ src, width: 1024, format: 'webp' })).src`
    - string URL → as-is
    - `null` → `''`
  - Markup, in `<Base title="Ray — things I drew, moved & wrote" bodyClass="home">`:
    - intro: `<h1>Things I drew,<br><span>moved</span> &amp; wrote.</h1><p>a sketchbook you can walk through</p>`
    - the `#trail` list: each `li > a` contains a small decorative `Art` image (width 240, `alt=""`, omitted when there's no image) plus its title and meta, so it works without JS. Don't use `TapedThumb` here: it renders its own `<a>`, and links can't nest.
    - `#trail-end`: "that's the highlights — see everything: videos · drawings · writing", each linked via `withBase`
    - the hint: "scroll ↓ to wander · hover a page · click to open"
    - the dotted progress line from the demo
  - With zero items the list is omitted, and the end sign still shows.
  - Without JS, everything is in normal flow: intro, then the list as a readable sketchbook list, then the end sign.
  - Add styles for `html.has-3d`:
    - `#trail` becomes `.sr-only`
    - intro, label, hint, progress and end sign become fixed overlays positioned as in the demo
- [ ] **Step 6: Verify.** Run `pnpm build && pnpm preview` and open `/`. Expected: with no 3D yet, the page shows the intro, the 5 featured placeholders as links (newest first), and the end sign. Every link reaches its piece page.
- [ ] **Step 7: Commit** (if approved). `git add -A && git commit -m "feat: home trail markup and layout maths"`

---

### Task 7: The sketch world (3D)

**Files:**
- Create: `src/scripts/sketch/lines.ts`, `src/scripts/sketch/page-card.ts`, `src/scripts/sketch-world.ts`
- Modify: `src/pages/index.astro` (add the `<script>`)

**Interfaces:**
- Consumes: everything in `layout.ts` (Task 6); the `#trail` DOM contract (Task 6)
- Produces:

```ts
// lines.ts: the demo's pencil system, unchanged in behaviour
export function sketchy(geo: BufferGeometry, opts?: { fill?: boolean; amt?: number }): Group;
export function boilable<T extends LineSegments | Line>(obj: T, amt: number): T;
export function boil(): void;                       // re-jitter every registered line
// page-card.ts
export type TrailItem = { title: string; meta: string; type: 'video' | 'drawing' | 'writing'; image: string; href: string };
export function paperCardCanvas(item: TrailItem): HTMLCanvasElement; // 512×384 lined paper, title via wrapLines (Caveat 600 46px), meta in red
export function pageTexture(item: TrailItem): CanvasTexture;          // starts as the paper card; swaps in the image once it loads
// sketch-world.ts
export function startSketchWorld(list: HTMLOListElement): boolean;    // false when WebGL is unavailable
```

- [ ] **Step 1: Port `lines.ts`** from the demo's `sketchy` / `boilable` / `boil` and materials. Use named imports from `three`, never `import * as THREE`, to keep the bundle small.
- [ ] **Step 2: `page-card.ts`.**
  - `paperCardCanvas` copies the demo's `art()` writing branch, using `wrapLines` with `ctx.measureText`.
  - `pageTexture` behaviour:
    1. Returns a texture of the paper card right away.
    2. If `item.image` is set, loads it with `img.crossOrigin = 'anonymous'`.
    3. On load, draws it cover-fit onto the same 512×384 canvas, adds the demo's play icon when `type === 'video'`, and sets `needsUpdate`.
    4. On error, keeps the paper card.
- [ ] **Step 3: `sketch-world.ts`.** Port the demo's scene with these changes:
  - **Items:** read from `list.querySelectorAll('a')` datasets instead of `WORK`. Positions come from `pagePosition`, the camera target from `cameraZ`, and `document.body.style.height` from `scrollHeightVh(count)`.
  - **Opening a piece:** a click or tap goes to `link.href`. There is no modal.
  - **Fine pointer:** hover raycast, label and turn-to-face as in the demo.
  - **Coarse pointer** (`matchMedia('(pointer: coarse)')`): no hover; the label shows for the page nearest the camera; a tap on the canvas opens it; 18 doodles instead of 36.
  - **Reduced motion** (`(prefers-reduced-motion: reduce)`): no `boil` interval, no parallax, and the camera z jumps straight to its target with no easing.
  - **Keyboard:** each list link's `focus` event does `scrollTo({ top: scrollForIndex(i, count, maxScroll) })` and marks that page as hovered, so it shows its label.
  - **End sign:** visible when progress > 0.97.
  - **Startup:** `startSketchWorld` returns `false` if `canvas.getContext('webgl2') || canvas.getContext('webgl')` is null. Otherwise it adds `has-3d` to `<html>` and returns `true`.
  - **Rendering:** pixel ratio stays at 1, as in the demo.
- [ ] **Step 4: Wire it up.** In `index.astro`: `<script>import { startSketchWorld } from '../scripts/sketch-world'; const l = document.getElementById('trail'); if (l) { try { startSketchWorld(l as HTMLOListElement); } catch (e) { document.documentElement.classList.remove('has-3d'); console.error(e); } }</script>`
- [ ] **Step 5: Weight check.**
  - Run `pnpm build`, then:
  - `node -e "const fs=require('fs'),z=require('zlib'),d='dist/_astro/';let t=0;for(const f of fs.readdirSync(d))if(f.endsWith('.js'))t+=z.gzipSync(fs.readFileSync(d+f)).length;console.log(Math.round(t/1024)+' KB gz')"`
  - Expected: ≤ 250 KB. If it's over, report the number rather than hiding it.
- [ ] **Step 6: Manual checks** with `pnpm preview` in a browser. Each should behave as described:
  1. The scroll-dive matches the demo: pages, doodles, boil, red trail and fog.
  2. Hover shows the label; a click opens the piece page.
  3. **Tab** from the nav moves the camera page by page with labels.
  4. **Reduced motion** (emulate it in devtools, or with the browser pane's `prefers-reduced-motion`): lines are still and there's no parallax.
  5. **Phone:** resize to 375×812 with touch emulation. Scrolling dives, the nearest page shows a label, and a tap opens it.
  6. **No WebGL:** in devtools, override `HTMLCanvasElement.prototype.getContext` to return `null` before load. The plain list shows, and no errors are thrown.
  7. **Broken image:** temporarily set `thumbnail: https://example.invalid/x.jpg` on `night-market.md`. That page shows the paper card with its title and there are no uncaught errors. Revert.
  8. No console errors throughout.
- [ ] **Step 7: Commit** (if approved). `git add -A && git commit -m "feat: 3D sketch world home page"`

---

### Task 8: README and final verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`:**
  - what the site is
  - setup (Node ≥ 22.23.4, `pnpm install`)
  - commands (`dev`, `build`, `preview`, `check`, `test`)
  - **how to add** a video, a drawing and a post, with one copy-paste frontmatter template each
  - the video-link table from spec §6.3, plus the Google Drive sharing note
  - `featured` and `draft`
  - where local videos go (`public/videos/`, under 100 MB, short loops only)
  - **how to remove the placeholders**: delete the "Placeholder —" entries and their JPGs, and `scripts/make-placeholders.mjs`
  - known limits: no host or domain yet; Drive may throttle
- [ ] **Step 2: Full check.** Run `pnpm test && pnpm check && pnpm build`. Expected: all tests pass, 0 check errors, and the build succeeds. Then `git status`: only intended files appear, with no lockfile other than `pnpm-lock.yaml`.
- [ ] **Step 3: Commit** (if approved). `git add -A && git commit -m "docs: README with how to add work"`
