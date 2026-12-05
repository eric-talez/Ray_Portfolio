# Pen-circle page transition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the 3D home page, clicking a page no longer jumps straight to its link. A red pen first circles the picked page (≈0.42 s), the scene fades to paper (≈0.24 s), then the browser navigates.

**Architecture:** One fixed, full-screen `<svg>` overlay above the WebGL canvas. On click, the picked card's frame corners are projected to screen pixels (the same `project()` maths the hover label already uses), a hand-drawn loop path is built around that box, its stroke is drawn in with the Web Animations API, then `document.body` fades out and `location.href` is set. The path maths is a pure function in `layout.ts` with a Vitest test.

**Tech Stack:** Astro 7.4, Three.js 0.187, TypeScript 5.9, Vitest 5, pnpm 11. No new dependencies.

## Design (short)

- **Intent:** a small, hand-drawn beat between "I picked this" and the next page, in the sketchbook style, instead of an abrupt jump.
- **Approaches considered** (shown as clickable demos on 2026-12-05):
  - A. Zoom into the page (camera flies in until it fills the screen). Strongest 3D feel, but more code in the render loop.
  - **B. Red pen circle, then fade to paper. Chosen by Ray:** the lightest and shortest of the four.
  - C. Tape peels off, page flips and grows. Most tactile, longest.
  - D. Red scribble covers the screen, then erases. Loudest.
- **Goals:** match demo B (loop shape, `#d6452b`, 3 px stroke, 420 ms draw, 240 ms fade after a 60 ms pause). Keep the change surgical: `sketch-world.ts` and one pure helper, nothing else.
- **Non-goals:** no animation on the destination page, no View Transitions API, no new config, no change to the flat section pages or the no-JS list.
- **Anti-goals:** never trap the user. Reduced motion, Ctrl/⌘-click, middle-click and keyboard (Enter on the hidden list links) keep today's instant behaviour. Pressing Back must not show a faded or circled home page.
- **Delay mitigation:** a `<link rel="prefetch">` for the target is added at click time, so the next page loads while the pen draws.

## Global Constraints

- Colours: red `#d6452b` (the site's `--red`).
- Timings: pen draw **420 ms**, easing `cubic-bezier(.5,0,.3,1)`; body fade **240 ms** with **60 ms** delay. Total ≈ 0.72 s.
- `prefers-reduced-motion: reduce` (the existing `still` flag) → navigate immediately, no animation.
- Ctrl/⌘-click and middle-click keep opening a new tab immediately (existing code paths unchanged).
- A second click while leaving must do nothing.
- A page restored from the back/forward cache (`pageshow` with `persisted`) must be fully reset: no pen path, body opacity back to 1, clicks work again.
- No new dependencies. No CSS file changes. Only these files change: `src/scripts/sketch/layout.ts`, `src/scripts/sketch-world.ts`, `tests/layout.test.ts`.

## Review Focus

1. **Back button after leaving.** Chrome restores the home page from bfcache with the WebAnimation `fill: 'forwards'` state intact. The `pageshow` handler must cancel the body fade, clear the overlay and reset `leaving`.
2. **Reduced motion and modifier clicks.** They must behave exactly as before.

### Task 1: Pen-circle transition on the home page

**Files:**
- Modify: `src/scripts/sketch/layout.ts` (append `penLoop`)
- Modify: `tests/layout.test.ts` (import `penLoop`, add one test)
- Modify: `src/scripts/sketch-world.ts` (import, overlay, click handler, `pageshow` reset)

- [ ] **Step 1: Write the failing test.** In `tests/layout.test.ts`, add `penLoop` to the existing import from `'../src/scripts/sketch/layout'`, then add this test as the last `it(...)` inside the existing `describe('trail layout', ...)` block:

```ts
  it('penLoop circles the box with one smooth path', () => {
    const d = penLoop(100, 50, 200, 150);
    const pts = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(p => [+p[1], +p[2]]);
    expect(d.startsWith('M')).toBe(true);
    expect(pts).toHaveLength(65);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    // it reaches past every side of the box, so it reads as a loop around it
    expect(Math.min(...xs)).toBeLessThan(100);
    expect(Math.max(...xs)).toBeGreaterThan(300);
    expect(Math.min(...ys)).toBeLessThan(50);
    expect(Math.max(...ys)).toBeGreaterThan(200);
  });
```

- [ ] **Step 2: Run it and see it fail.** Run `pnpm test`. Expected: the new test fails because `penLoop` is not exported.

- [ ] **Step 3: Add `penLoop`.** Append to the end of `src/scripts/sketch/layout.ts`:

```ts

// A quick pen loop around a screen box (px): a bit more than one lap, drifting outward. Returns an SVG path.
export function penLoop(x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2, cy = y + h / 2, rx = w / 2 + 12, ry = h / 2 + 12;
  let d = '';
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2 * 1.12 - 2.3, s = 1 + Math.sin(i * 0.6) * 0.025 + (i / 64) * 0.07;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(t) * rx * s).toFixed(1)} ${(cy + Math.sin(t) * ry * s).toFixed(1)}`;
  }
  return d;
}
```

- [ ] **Step 4: Run the tests and see them pass.** Run `pnpm test`. Expected: all tests pass.

- [ ] **Step 5: Wire it into the sketch world.** In `src/scripts/sketch-world.ts`:

  (a) Add `penLoop` to the existing import from `'./sketch/layout'` (line 6), keeping the other names.

  (b) Replace the current click handler:

```ts
  canvas.addEventListener('click', e => {
    if (hovered < 0) return;
    if (e.ctrlKey || e.metaKey) open(items[hovered].href, '_blank', 'noopener'); else location.href = items[hovered].href;
  });
```

  with:

```ts
  // leaving: the red pen circles the picked page, the scene fades to paper, then we go
  const pen = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pen.setAttribute('aria-hidden', 'true');
  pen.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:7;pointer-events:none';
  document.body.append(pen);
  let leaving = false;
  const leave = (card: Group, href: string) => {
    leaving = true;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href })); // loads while the pen draws
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [cx, cy] of [[-2.15, -1.65], [2.15, -1.65], [2.15, 1.65], [-2.15, 1.65]]) {
      v.set(cx, cy, 0).applyMatrix4(card.matrixWorld).project(camera);
      const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    pen.innerHTML = `<path d="${penLoop(x0, y0, x1 - x0, y1 - y0)}" fill="none" stroke="#d6452b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    const path = pen.firstElementChild as SVGPathElement, len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len}`;
    path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished
      .then(() => document.body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 60, fill: 'forwards' }).finished)
      .then(() => { location.href = href; }, () => {}); // cancelled by a bfcache restore: stay
  };
  // Back restores this page from the bfcache with the fade still applied
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false; pen.innerHTML = '';
    document.body.getAnimations().forEach(a => a.cancel());
  });
  canvas.addEventListener('click', e => {
    if (hovered < 0 || leaving) return;
    const { href } = items[hovered];
    if (e.ctrlKey || e.metaKey) open(href, '_blank', 'noopener');
    else if (still) location.href = href;
    else leave(cards[hovered], href);
  });
```

  Leave the `auxclick` handler and everything else unchanged. `v`, `camera`, `cards`, `items`, `hovered`, `still` and `Group` already exist in this file.

- [ ] **Step 6: Typecheck and test.** Run `pnpm check` and `pnpm test`. Expected: 0 errors, all tests pass. Then run `pnpm build`. Expected: build completes.

- [ ] **Step 7: Commit.**

```bash
git add src/scripts/sketch/layout.ts src/scripts/sketch-world.ts tests/layout.test.ts
git commit -m "feat: red pen circles the picked page before leaving the home page"
```
