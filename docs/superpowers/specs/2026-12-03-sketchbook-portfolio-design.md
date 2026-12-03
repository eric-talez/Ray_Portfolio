# Ray's portfolio: "Sketch world" design

Date: 2026-12-03 · Status: draft, awaiting Ray's approval
Reference demo: [2026-12-03-sketch-world-demo.html](2026-12-03-sketch-world-demo.html) (open in a browser; it loads Three.js and fonts from CDNs)

## 1. Intent

A personal portfolio site, made for Ray first. Visitors come to look around at what Ray has made so far:

- **videos**: mostly screen recordings and animations
- **illustrations**
- **writing**: blog posts
- more sections later ("rest TBD")

It is not a hire-me site: no services, pricing or sales pitch. Ray wants it to feel like lusion.co (interactive web design, 3D visuals) but in a hand-drawn, sketchy style. Ray picked **demo B, "Sketch world"**: a 3D sketchbook you scroll-dive through.

## 2. Goals, non-goals, anti-goals

**Goals**
- Home page is the Sketch world: scrolling dives forward through Ray's featured work.
- Every piece has its own page and its own shareable link.
- Adding work means adding a file to the project. No admin screen.
- Videos can come from YouTube, Vimeo, Google Drive, or a direct video file/link.
- Fast on phones; usable by keyboard and screen reader.

**Non-goals (for now)**
- Login, database, browser-based editor (a git-based editor such as Decap CMS can be added later without a rebuild).
- Comments, search, filters, tags, analytics, newsletter, contact form, RSS.
- 3D on any page other than the home page.
- Dark mode (the paper look is the brand).
- Choosing a host or domain, and deploy setup.

**Anti-goals** (the site fails if any of these happen, even if it "works")
- The 3D upstages the work or makes the site slow or janky on a normal phone.
- The site only works with a mouse, or breaks for screen readers or "reduce motion" users.
- Copying lusion.co's assets, code or text. It is inspiration only.
- Needing paid fonts or paid services to run.

## 3. Constraints

- Output is a static site (plain files) so any free static host can serve it.
- Video files: GitHub rejects files over 100 MB. Long recordings live on YouTube/Vimeo/Drive. Only short loops (a few MB) go in the repo.
- Google Drive videos must be shared "Anyone with the link". Drive may block playback on heavily viewed files and gives no reliable thumbnail.
- Fonts must be free for web use. Cabin Sketch and Caveat are SIL Open Font License (Google Fonts).
- Machine has Node 22.18 and pnpm 11.5. Use pnpm.
- The host isn't chosen yet, so internal links and asset paths must respect Astro's `base` setting. That way the site also works from a sub-path such as a GitHub Pages project site. (My call: it's cheap now and painful to retrofit.)
- Note: the `AGENTS.md` in the parent folder belongs to a different project (Full Automated Agent). Its stack and product rules do not apply here.

## 4. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | **Astro** static site builder + vanilla Three.js (as in the demo) | Content as files with checked fields, built-in image resizing, 3D code loads only on home, demo code carries over. Small learning curve. | **Picked by Ray** |
| B | Hand-written HTML + a custom script that builds pages from files | Fewest installs, but rebuilds what a site builder already does (templates, image resizing, lists) and leaves a script to maintain. | Dropped |
| C | Next.js + React + React Three Fiber | Strong for app-like sites, but ships React to every page, much more setup, demo's 3D code must be rewritten. | Dropped |
| — | Single-page app | Pieces wouldn't get real shareable links. | Dropped early |

## 5. What Ray decided

1. Personal site; visitors browse.
2. New work is added as files in the project ("leave it as a stub for now": no editor yet).
3. A video can be any of: YouTube link, Vimeo link, Google Drive link, direct video file or link.
4. Look: demo B, Sketch world, keeping the scroll-dive.
5. The home trail shows **featured picks only**. Everything else lives on the section pages.
6. Build with Astro.
7. All site text is in English (`lang="en"`), so the Latin-only sketchy fonts cover everything.

## 6. The design

### 6.1 Pages and URLs

| URL | Page |
|---|---|
| `/` | Home: the Sketch world dive |
| `/videos/` and `/videos/<slug>/` | Video list, one page per video |
| `/drawings/` and `/drawings/<slug>/` | Illustration list, one page per illustration |
| `/writing/` and `/writing/<slug>/` | Post list, one page per post |
| `/about/` | About Ray |
| 404 | Not-found page in the same style |

A future section = one new content folder + its list and detail pages, following the same pattern.

### 6.2 Content files

```
src/content/
  videos/<slug>.md
  drawings/<slug>.md      (image file next to it, or an image URL)
  writing/<slug>.md
  about.md
```

Fields (frontmatter). The build **fails with a clear message** if a required field is missing or wrong:

| Field | Where | Required | Notes |
|---|---|---|---|
| `title` | all | yes | |
| `date` | all | yes | `YYYY-MM-DD` |
| `featured` | all | no (default `false`) | `true` puts it on the home trail |
| `summary` | all | no | one line, used in lists and link previews |
| `draft` | all | no (default `false`) | `true` keeps it out of the built site |
| `video` | videos | yes | YouTube / Vimeo / Drive link, direct `.mp4`/`.webm` URL, or a file path in the repo |
| `kind` | videos | no (default `animation`) | `animation` or `recording` |
| `thumbnail` | videos | yes, **except YouTube** | YouTube's own thumbnail is used when omitted |
| `image` | drawings | yes | file path in the repo, or image URL |
| `medium` | drawings | no | e.g. "gouache + digital" |
| `cover` | writing | no | image shown on the trail and list |

The Markdown body is optional notes for videos and drawings, and the post itself for writing.

Example video entry:

```md
---
title: Walk cycle test
date: 2026-11-20
video: https://youtu.be/abc123
kind: animation
featured: true
---
Eight-second loop, animated on twos.
```

### 6.3 Video links → player

One small, unit-tested function turns the `video` value into a player:

| Input | Player |
|---|---|
| `youtube.com/watch?v=ID`, `youtu.be/ID`, `youtube.com/shorts/ID` | iframe `youtube-nocookie.com/embed/ID` |
| `vimeo.com/ID` or unlisted `vimeo.com/ID/HASH` | iframe `player.vimeo.com/video/ID` (with `?h=HASH`) |
| `drive.google.com/file/d/ID/...` | iframe `drive.google.com/file/d/ID/preview` |
| URL or repo path ending `.mp4` / `.webm` | native `<video controls>` |
| anything else | **build error** naming the file |

Players are 16:9, responsive, lazy-loaded, and every iframe has a `title`. In a post, a video link on a line by itself becomes a player too. Plain Markdown images work in posts as usual.

### 6.4 Home page: Sketch world

Follows the reference demo:

- **Opening view:** paper-textured background. "Ray" in Cabin Sketch top-left. Nav (videos · drawings · writing · about) in Caveat with a red squiggle underline on hover. Big intro line ("Things I drew, moved & wrote."), the hint "scroll ↓ to wander", and a dotted progress line on the right.
- **3D scene** (vanilla Three.js, canvas fixed behind the page):
  - Featured pieces hang as taped-up colour pages on alternating sides, spaced along depth.
  - Low-poly pencil doodles float between them, drawn as lines only. Each outline is drawn twice and re-jittered about 9 times a second, the "boil" of hand-drawn animation.
  - A red dashed trail runs through the pages.
  - Fog fades distant things into the paper colour.
- **Scroll** drives the camera forward, eased. Page height grows with the number of featured pieces. **Mouse** adds gentle parallax.
- **Hover** a page: it turns to face you, grows slightly, and shows its title and kind/year in handwriting. **Click** goes to that piece's page.
- **Page images:**
  - Drawings use a resized copy of their image.
  - Videos use their thumbnail plus a play icon.
  - Posts use their `cover`, or a generated "lined paper" card with the title in Caveat, as in the demo.
- **Order:** featured pieces, newest first. If nothing is featured, show the latest 8 so the home page is never empty.
- **End of the trail:** a handwritten sign: "that's the highlights — see everything: videos · drawings · writing".

**Fallbacks and access (required, not optional):**
- Every trail piece is also a real link in the page (an ordered list). Tabbing to one flies the camera to it. Screen readers get the list.
- **No WebGL, or the script fails:** that same list is shown as a plain sketchbook-style list of featured pieces.
- **`prefers-reduced-motion`:** no boil, no parallax, no eased glide. Scroll still moves through the pages.
- **Phones (touch, narrow):** touch scroll drives the dive, about half the doodles, pixel ratio 1, no hover. The label shows for the page nearest the centre, and tap opens it.
- **Weight:** only the home page loads Three.js. Keep home-page JavaScript under about 250 KB gzipped and page textures at or under 1024 px wide.

### 6.5 Section and piece pages (flat, no 3D)

Same header, paper background and fonts.

- **Videos / Drawings lists:** grid of taped-up thumbnails, each slightly rotated (rotation fixed per piece so it doesn't change on reload). Handwritten title and year underneath. Videos show a play icon and "animation" or "recording". Newest first.
- **Writing list:** notebook-style entries with title, date and summary. Newest first.
- **Video page:** title, date, kind, player, notes.
- **Drawing page:** title, date, medium, large responsive image (click for the full-size original), notes.
- **Post page:** title and date in the sketchy fonts. Body text in a plain, readable font for comfortable long reading.
- Every piece page has previous/next links within its section.
- **About:** rendered from `about.md`.

### 6.6 Placeholder content

The first build ships about 8 clearly marked placeholder entries across the three sections, some featured, with generated placeholder art. This lets the site be seen working. The README explains how to delete them and add real ones.

### 6.7 Adding work

Add a file (plus image or video if local) to the right folder, then run `pnpm dev` to preview. Committing and pushing triggers a rebuild once a host is set up. The README has a copy-paste template for each type and the video-link rules from 6.3.

### 6.8 Checking it works

- Unit tests for the video-link function (every row of the table in 6.3, including the error).
- `astro check` and `pnpm build` must pass.
- Manual check in a browser:
  - the dive, hover and click
  - keyboard tabbing through the trail
  - reduced motion
  - the no-WebGL fallback
  - phone width

## 7. Calls made for Ray (please check)

1. **Fonts:** Cabin Sketch (headings) + Caveat (nav, captions, labels), not Angleton, read from Ray picking the sketchy demo. Long post text uses a plain readable font.
2. **"drawings"** is the nav label and URL for illustrations, as in the demo. Renaming after launch breaks shared links, so settle it before going live.
3. Clicking a page on the trail goes to the piece's own page, not a pop-up.
4. Trail order is newest first. If nothing is featured, the latest 8 are shown. A "see everything" sign sits at the end.
5. Thumbnails are required for every video except YouTube.
6. No 3D off the home page.
7. Hosting, domain and deploy setup are left for later.
8. "Ray" is the displayed name, taken from the project folder name.
9. The first build includes placeholder content.

## 8. Left to the builder

- Astro project layout, component split, and CSS approach.
- How fonts are loaded. Self-hosting is preferred, so no third-party font requests.
- Test runner.
- Exact 3D tuning: spacing, speeds, doodle count, fog distances.
- Image resizing settings.
- How "tab to a piece flies the camera there" is wired.

## 9. Later

Hosting and domain. A browser editor (Decap CMS). New sections ("rest TBD"). RSS for writing. Real content.
