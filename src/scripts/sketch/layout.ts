export const GAP = 9, FIRST_Z = -8, CAMERA_START_Z = 14;

const clamp01 = (n: number) => (Number.isNaN(n) ? 0 : Math.min(1, Math.max(0, n)));
const travel = (count: number) => Math.max(count - 1, 0) * GAP + 12;

export function pagePosition(i: number): { x: number; y: number; z: number } {
  return { x: i % 2 ? 3.4 : -3.4, y: [0.3, -0.5, 0.7][i % 3], z: FIRST_Z - i * GAP };
}

export function cameraZ(progress: number, count: number): number {
  return CAMERA_START_Z - clamp01(progress) * travel(count);
}

// Scroll offset that puts the camera 10 units in front of page i.
export function scrollForIndex(i: number, count: number, maxScroll: number): number {
  return clamp01((12 + i * GAP) / travel(count)) * maxScroll;
}

export function scrollHeightVh(count: number): number {
  return Math.max(2, count) * 90;
}

export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number, maxLines = 3): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || measure(next) <= maxWidth) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] += '…';
  return kept;
}
