# Ray's Portfolio

A personal portfolio in a hand-drawn "sketchbook" style. The home page is a 3D sketch world: scrolling moves forward through Ray's featured work. Each video, drawing and post also has its own page.

The site is static (plain HTML, CSS and JavaScript files), built with [Astro](https://astro.build). Work is added by adding files. There is no editor.

## Setup

You need Node 22.23.4 or newer and pnpm.

```sh
pnpm install
```

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Preview the site locally while you work |
| `pnpm build` | Build the static site into `dist/` |
| `pnpm preview` | Serve the last build locally |
| `pnpm check` | Check the content files and the Astro code for errors |
| `pnpm test` | Run the unit tests |

A content mistake (a missing field, a bad video link, a missing image) makes the build fail with a message that names the file.

## Where things live

```text
src/content/videos/<slug>.md      one file per video
src/content/drawings/<slug>.md    one file per drawing, plus its image file
src/content/writing/<slug>.md     one file per post
src/pages/about.md                the About page
public/videos/                    short local video files (see below)
```

The slug is the file name without `.md`. For example, `src/content/videos/night-market.md` gives the page `/videos/night-market/`.

Each file starts with a frontmatter block between two `---` lines. Text below it is the body.

## Add a video

Copy this into `src/content/videos/<slug>.md`:

```md
---
title: "Walk Cycle Test"
date: 2026-11-20
kind: animation
featured: false
video: https://youtu.be/YOUR_ID
summary: "One line about the video."
---

Optional notes shown under the player.
```

- `kind` is `animation` (default) or `recording`.
- A YouTube video gets its thumbnail automatically. For any other video, add a thumbnail:
  `thumbnail: ./my-thumb.jpg` (an image file in the same folder) or `thumbnail: https://...` (an image URL).

## Add a drawing

Put the image file in `src/content/drawings/` next to the `.md` file, then copy this into `src/content/drawings/<slug>.md`:

```md
---
title: "Harbour at Dusk"
date: 2026-07-15
featured: false
image: ./harbour-at-dusk.jpg
medium: "gouache"
alt: "Boats at a quiet harbour at dusk."
summary: "One line about the drawing."
---

Optional notes.
```

- `image` is required. It is a file next to the `.md` file, or an image URL.
- `alt` (optional) describes the picture for screen readers. If you leave it out, the title is used.

## Add a post

Copy this into `src/content/writing/<slug>.md`. Write the post below the frontmatter in normal Markdown:

```md
---
title: "Notes on Colour Scripts"
date: 2026-08-18
featured: false
summary: "One line shown in lists and link previews."
# cover: ./colour-scripts.jpg   (optional; the image file must sit next to this post)
---

Your post text. Use blank lines between paragraphs.
```

- `cover` (optional) is an image shown on the home trail and the post list.
- To put a video in a post, put its link alone on its own line, with blank lines around it. It becomes a player. Use a full `https://` link from the table below. A bare file path such as `/videos/loop.webm` does not become a player inside a post.

## Video links

The `video` field (and a video link in a post) accepts only these forms:

| Link form | Player |
| --- | --- |
| `https://www.youtube.com/watch?v=ID` (also `m.youtube.com`) | YouTube |
| `https://youtu.be/ID` | YouTube |
| `https://www.youtube.com/shorts/ID` | YouTube |
| `https://www.youtube.com/embed/ID` | YouTube |
| `https://vimeo.com/ID` | Vimeo |
| `https://vimeo.com/ID/HASH` (unlisted Vimeo video) | Vimeo |
| `https://drive.google.com/file/d/ID/view` | Google Drive |
| Any `https://...` link ending in `.mp4` or `.webm` | Plain video player |
| A file in the site folder, such as `/videos/loop.webm` | Plain video player |

These are **not** accepted. The build fails on them:

- YouTube `/live/` links
- Google Drive links like `https://drive.google.com/file/u/0/d/ID/...`. Use the plain `https://drive.google.com/file/d/ID/view` share link instead.
- Any other page link, such as `https://example.com/page`, or a file type other than `.mp4` or `.webm` (for example `.mov`)

**Google Drive:** set the file to "Anyone with the link" before you paste the link. Drive gives no thumbnail, so add a `thumbnail:` for Drive videos. Drive may block playback on files that get many views.

**Local video files:** put them in `public/videos/` and link them as `/videos/<file>`. Keep them short (a few MB, looping clips only). GitHub rejects files over 100 MB, so long recordings belong on YouTube, Vimeo or Drive.

## Featured and draft

- `featured: true` puts a piece on the home trail. The trail shows featured pieces, newest first.
- If nothing is featured, the trail shows the latest 8 pieces instead.
- `draft: true` keeps a piece out of the built site. Use it for unfinished work. The page is hidden, but an image file next to it is still copied into the build (under an unlinked hashed name), so don't rely on draft to keep an image private.

## Remove the placeholders

The site ships with placeholder entries so it can be seen working. Each one is marked in one of two ways: its summary starts with `Placeholder —`, or its frontmatter has a `# Placeholder` comment. To remove them:

1. Delete these entries (the `.md` files):
   - `src/content/videos/inking-a-page.md`
   - `src/content/videos/night-market.md`
   - `src/content/videos/walk-cycle-test.md`
   - `src/content/drawings/fox-in-the-snow.md`
   - `src/content/drawings/harbour-at-dusk.md`
   - `src/content/drawings/moth-study.md`
   - `src/content/drawings/unfinished-sketch.md`
   - `src/content/writing/how-i-storyboard-a-loop.md`
   - `src/content/writing/notes-on-colour-scripts.md`
2. Delete their placeholder images: `src/content/drawings/fox-in-the-snow.jpg`, `harbour-at-dusk.jpg`, `moth-study.jpg`, `unfinished-sketch.jpg` and `src/content/videos/night-market.jpg`.
3. Delete `scripts/make-placeholders.mjs`. It only generated those JPGs.
4. Replace the placeholder text in `src/pages/about.md` with your own words.

The placeholder videos link to a Big Buck Bunny clip (CC-BY, Blender Foundation).

## Known limits

- No host or domain is chosen yet. Deploying is not set up.
- Links and asset paths follow the `base` setting in `astro.config.ts`, which is `/` for now. If the site is served from a sub-path, change `base` there.
- Google Drive may throttle or block heavily viewed videos, and gives no thumbnail.
- There is no editor. Add and change work by editing files, then run `pnpm dev` to preview.
