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
