type Dated = { data: { date: Date } };

export function newestFirst<T extends Dated>(items: T[]): T[] {
  return [...items].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function pickTrail<T extends { data: { date: Date; featured: boolean } }>(items: T[], fallback = 8): T[] {
  const sorted = newestFirst(items);
  const featured = sorted.filter(i => i.data.featured);
  return featured.length ? featured : sorted.slice(0, fallback);
}

export function prevNext<T extends { id: string }>(items: T[], id: string): { newer: T | null; older: T | null } {
  const i = items.findIndex(x => x.id === id);
  if (i < 0) return { newer: null, older: null };
  return { newer: items[i - 1] ?? null, older: items[i + 1] ?? null };
}

export function rotationFor(seed: string): number {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 601) / 100 - 3;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}
